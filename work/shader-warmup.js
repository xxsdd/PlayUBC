import {snowLevel,wetLevel} from './campus-weather.js';
// Keep temporary and distant building surfaces continuous with their finished materials.
function outdoorProxy(m){
 m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{snowLevel,wetLevel})
   shader.fragmentShader='uniform float snowLevel,wetLevel;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float flat26=smoothstep(.79,.98,abs(inverseTransformDirection(normal,viewMatrix).y));
     float sheen26=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
     outgoingLight*=1.-flat26*wetLevel*.27;
     outgoingLight+=vec3(.12,.15,.18)*flat26*wetLevel*sheen26;
     outgoingLight=mix(outgoingLight,vec3(.73,.81,.91)*(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.09)),snowLevel*flat26*.94);
     #include <opaque_fragment>`)
 }
}
import {BufferAttribute,BufferGeometry,DynamicDrawUsage,Vector3,Frustum,Matrix4,Sphere,Box3,Group,MeshLambertMaterial,MeshBasicMaterial,MeshDepthMaterial,RGBADepthPacking,BackSide,DoubleSide} from 'three';

import {lightingBudget} from './lighting-budget.js';
import {campusOcclusion} from './campus-occlusion.js';

// Split only the static, world-space terrain and facade index lists. A single
// draw per material remains, but triangles in cells behind the camera are
// never sent to the GPU. Keep nearby shadow casters on all sides.
function cellIndex(mesh,margin){
  const g=mesh.geometry,pos=g.attributes.position,idx=g.index?.array;
  const length=idx?.length??pos.count;
  if(length<9000)return null;
  const cells=new Map(),pt=new Vector3();
  for(let i=0;i<length;i+=3){
    pt.fromBufferAttribute(pos,idx?idx[i]:i);
    const key=Math.floor(pt.x/72)*4096+Math.floor(pt.z/72);
    let cell=cells.get(key);
    if(!cell){cell={box:new Box3(),ids:[]};cells.set(key,cell)}
    for(let j=i;j<i+3;j++){
      const k=idx?idx[j]:j;
      cell.ids.push(k);cell.box.expandByPoint(pt.fromBufferAttribute(pos,k));
    }
  }
  const Index=pos.count<65535?Uint16Array:Uint32Array;
  for(const cell of cells.values()){
    cell.ids=new Index(cell.ids);
    cell.sphere=cell.box.getBoundingSphere(new Sphere());
    cell.sphere.radius+=16;
  }
  const buf=new BufferAttribute(new Index(length),1).setUsage(DynamicDrawUsage);
  let active=[],next=[];
  g.setIndex(buf);
  return (eye,view)=>{
    // Keep the identical prefix already on the GPU. A small turn often
    // crosses no cell boundaries at all, or only changes the tail.
    let n=0,start=-1;
    for(const {sphere,ids} of cells.values()){
      if(sphere.center.distanceToSquared(eye)>(margin+sphere.radius)**2&&!view.intersectsSphere(sphere))continue;
      if(start<0&&active[next.length]!==ids)start=n;
      if(start>=0)buf.array.set(ids,n);
      next.push(ids);n+=ids.length;
    }
    const prev=active;active=next;next=prev;next.length=0;
    g.setDrawRange(0,n);
    // Keep any pending ranges until Three has consumed them.
    if(start>=0){
      const pending=buf.updateRanges[0];
      if(pending){
        n=Math.max(n,pending.start+pending.count);
        start=Math.min(start,pending.start);
        buf.clearUpdateRanges();
      }
      buf.addUpdateRange(start,n-start);buf.needsUpdate=true;
    }
  };
}

function viewCells(scene,camera,mobile){
  const update=scene.children.filter(m=>m.userData.campusGrid).map(m=>cellIndex(m,mobile?74:158)).filter(Boolean);
  const eye=new Vector3(Infinity,0,0),matrix=new Matrix4(),view=new Frustum();
  const previous=new Matrix4(),pose=camera.quaternion.clone();
  return ()=>{
    if(eye.distanceToSquared(camera.position)<12**2&&pose.angleTo(camera.quaternion)<.055&&previous.equals(camera.projectionMatrix))return;
    camera.updateMatrixWorld();eye.copy(camera.position);pose.copy(camera.quaternion);
    previous.copy(camera.projectionMatrix);
    // Widen by 12% for small turns between index updates.
    matrix.copy(previous);matrix.elements[0]*=.88;matrix.elements[5]*=.88;
    view.setFromProjectionMatrix(matrix.multiply(camera.matrixWorldInverse));
    for(const refresh of update)refresh(eye,view);
  };
}


// The wall builder emits each triangle or quad with its own consecutive
// vertices. Drop only complete thin faces, never one half of a window bay.
// Shadow and colour passes use the same LOD. Share small vertex buffers.
export function wallShell(g){
  if(!g.index||g.index.count<1200)return g;
  const p=g.attributes.position,idx=g.index.array,kept=new idx.constructor(idx.length);
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),other=new Vector3();
  let n=0;
  for(let i=0;i<idx.length;){
    const quad=idx[i]===idx[i+3]&&idx[i+2]===idx[i+4];
    a.fromBufferAttribute(p,idx[i]);
    b.fromBufferAttribute(p,idx[i+1]).sub(a);
    c.fromBufferAttribute(p,idx[i+2]).sub(a);
    let area=b.cross(c).length();
    if(quad)area+=other.fromBufferAttribute(p,idx[i+5]).sub(a).cross(c).length();
    const end=i+(quad?6:3);
    if(area>=.82){while(i<end)kept[n++]=idx[i++];}
    i=end;
  }
  if(!n||n>idx.length*.85)return g;
  const shell=new BufferGeometry();
  // A sparse index still uploads the entire original vertex array. Compact
  // only large, sparse survey walls, retaining every surviving corner.
  const compact=g.attributes.finishType&&p.count>3000&&n<idx.length*.42;
  let count=0,source;
  if(compact){
    const remap=new Uint32Array(p.count);
    source=new Uint32Array(n);
    for(let i=0;i<n;i++){
      const j=kept[i];
      if(!remap[j]){source[count]=j;remap[j]=++count}
      kept[i]=remap[j]-1;
    }
  }
  for(const k of ['position','normal','color']){
    let attr=g.attributes[k];
    if(!attr)continue;
    if(compact){
      const part=new BufferAttribute(new attr.array.constructor(count*attr.itemSize),attr.itemSize,attr.normalized);
      for(let i=0;i<count;i++)part.copyAt(i,attr,source[i]);
      attr=part;
    }
    shell.setAttribute(k,attr);
  }
  shell.setIndex(new BufferAttribute(compact&&count<65536?new Uint16Array(kept.subarray(0,n)):kept.slice(0,n),1));
  shell.boundingSphere=g.boundingSphere;shell.boundingBox=g.boundingBox;
  return shell;
}

// Mesh detail and shader preparation use the same view. Keep the near
// shadow casters, but never compile the whole city just to enter a street.
export function viewScope(renderer,scene,camera,mobile=false){
  const updateCells=viewCells(scene,camera,mobile);
  const occlusion=campusOcclusion(scene,camera);
  const bounds=new Sphere(),box=new Box3(),hidden=[],distant=[];
  const outlines=new WeakMap(),finishes=new WeakMap(),facades=new WeakMap();
  // The spectator approach faces away from the district seen on spawn.
  // Spread its skyline conversion over idle frames near the stadium only.
  let stadium=false,scan=0;
  function prepareSkyline(){
    const start=performance.now();
    for(let n=0;scan<scene.children.length&&n<100;scan++,n++){
      const o=scene.children[scan],g=o.geometry;
      if(!o.userData.campusStatic||!o.name.endsWith('/wall')||!g?.attributes.finishType||
          !g.boundingBox||outlines.has(g)||g.boundingBox.distanceToPoint(camera.position)<200)continue;
      outlines.set(g,wallShell(g));
      if(performance.now()-start>.75){scan++;break}
    }
  }
  const fullWalls=new WeakSet();
  const identity=new Matrix4();
  let wallBudget,range;
  const facade=new MeshLambertMaterial({vertexColors:true,side:DoubleSide});
  outdoorProxy(facade);
  const previous=new Vector3(Infinity,0,0),view=new Frustum(),matrix=new Matrix4();
  const parallel=renderer.extensions.has('KHR_parallel_shader_compile');
  const progressive=!!(renderer.properties?.get&&renderer.compileAsync);
  const batchSize=parallel&&!mobile?2:1;
  const batch=new Group();
  const previews=new WeakMap(),waiting=new Map(),pending=new Set();
  const forecast=new Frustum(),lead=new Vector3(),destination=new Vector3(),uploads=[];
  let lastTime=0,reach=0,epoch=0;
  const linking=new Map();
  const skinDepth=new MeshDepthMaterial({depthPacking:RGBADepthPacking,side:BackSide});
  let delay=0;
  function warmShared(){
    // Canopies and instanced street details can appear all at once on a
    // turn. Prime their shared variants, including the foliage depth pass.
    const seen=new Set(),variants=new Set();
    scene.traverse(o=>{
      // The stadium spawn reverses the camera. Warm one representative of
      // each shared variant, not every sign, nameplate or building texture.
      const m=o.material;
      if(!variants.has('bay')&&o.userData.campusGrid&&m?.userData?.bayLight&&m.map&&m.emissiveMap){
        // The image decode may still be pending. Warm the textured variant
        // using its real Texture objects without forcing an early upload.
        variants.add('bay');
        const tile=Object.create(o);tile.children=[];batch.children.push(tile);
        const leaf=Object.create(o);leaf.children=[];leaf.material=previewMaterial(m);batch.children.push(leaf);
      }
      const variant=m?.isMeshBasicMaterial&&(o.isInstancedMesh||m.map)?
        'batch'+[!!o.isInstancedMesh,!!m.map,!!o.instanceColor,m.side,m.vertexColors,m.transparent].join('/'):
        o.isSprite&&m?.map&&!m.fog?'sprite':o.name?.endsWith('/sign')&&m?.isMeshStandardMaterial?'sign':null;
      const shared=variant&&!variants.has(variant);
      if(shared)variants.add(variant);
      const street=o.isInstancedMesh&&o.material?.isMeshLambertMaterial&&!o.userData.groundDetail;
      const fighter=stadium&&o.geometry?.attributes.surfaceData;
      if(!shared&&!fighter&&!o.userData.sharedFoliage&&!o.isSkinnedMesh&&!street&&!o.customDepthMaterial&&
        !o.userData.primeShader&&!o.isPoints&&!(o.isInstancedMesh&&o.material?.isShaderMaterial))return;
      if(!seen.has(o.material)&&prepared.get(o)!==o.material){
        seen.add(o.material);
        const leaf=Object.create(o);leaf.children=[];batch.children.push(leaf);
      }
      const depth=o.customDepthMaterial??(o.isSkinnedMesh&&skinDepth);
      if(depth&&!seen.has(depth)){
        seen.add(depth);
        const leaf=Object.create(o);leaf.children=[];leaf.material=depth;batch.children.push(leaf);
      }
    });
  }
  let prepared=new WeakMap(),lastTarget;
  function exchange(o,material,geometry=o.geometry){
    distant.push(o,o.material,o.geometry);o.material=material;o.geometry=geometry;
  }
  function detail(o){
    if(!o.isMesh||!o.frustumCulled||o.isInstancedMesh||o.isBatchedMesh||o.isSkinnedMesh||o.userData.campusGrid)return;
    const g=o.geometry;
    if(!g.boundingSphere)g.computeBoundingSphere();
    // Preserve terrain, sky and the skyline. Beyond scan range the full-size
    // facades keep their vertex colours and room lights, without compiling
    // a different surface shader for every block behind the foreground.
    const site=o.userData.surveyShell;
    const wall=g.attributes.finishType&&o.name.endsWith('/wall');
    const baked=o.userData.campusStatic&&o.matrixWorld.equals(identity);
    let sphere=g.boundingSphere;
    if(!site){
      if(!baked)sphere=bounds.copy(sphere).applyMatrix4(o.matrixWorld);
      if(sphere.radius>180||!wall&&sphere.center.distanceToSquared(camera.position)<(range+sphere.radius)**2)return;
    }
    if(!g.boundingBox)g.computeBoundingBox();
    // Surveyed exteriors are immutable. Keep their world-space boxes across
    // frames, invalidating on a transform or geometry change.
    let world=box;
    if(baked)world=g.boundingBox;
    else if(site||g.attributes.finishType){
      let cached=facades.get(o);
      if(!cached||cached.g!==g||!cached.matrix.equals(o.matrixWorld)){
        cached={g,matrix:o.matrixWorld.clone(),box:g.boundingBox.clone().applyMatrix4(o.matrixWorld)};
        facades.set(o,cached);
      }
      world=cached.box;
    }else box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    const distance=world.distanceToPoint(camera.position);
    // Prime the full facade before its detail threshold. Keep the current
    // lens, geometry and shadow pass unchanged until we reach the site.
    if(reach&&(site||wall)&&distance>=range&&distance<range+reach&&
       world.distanceToPoint(destination)<range&&forecast.intersectsBox(world)){
      const m=o.material;
      if(m?.isMeshStandardMaterial&&!waiting.has(m)&&!pending.has(m)&&!renderer.properties.get(m).currentProgram)
        waiting.set(m,{o,g,priority:2000+distance});
    }
    // Keep the actual silhouette in the shadow map behind the player,
    // without submitting sub-window trim for the entire outer cascade.
    if(distance<range&&(!wall||distance<72||view.intersectsBox(world))){
      if(!wall||fullWalls.has(g)||g.attributes.position.count<=3000)return;
      // Reveal large full-detail meshes in batches after a jump, using
      // their real silhouette for both shadows and colour in the interim.
      if(distance<24||wallBudget>0){
        wallBudget-=g.attributes.position.count;
        fullWalls.add(g);return;
      }
    }
    if(site){
      // Keep the building silhouettes and per-room lighting across campus.
      // Skip per-site material scan decodes for panels too far to resolve.
      const m=o.material;
      let far=finishes.get(m);
      if(!far){
        far=new MeshLambertMaterial({color:m.color,side:DoubleSide,emissive:m.emissive});
        finishes.set(m,far);
      }
      far.emissiveIntensity=m.emissiveIntensity;
      exchange(o,far);
      return;
    }
    if(wall){
      if(!outlines.has(g))outlines.set(g,wallShell(g));
      exchange(o,facade,outlines.get(g));
    }else if(!g.attributes.finishType&&sphere.radius>27){
      return;
    }else if(!g.attributes.finishType||!o.name.endsWith('/window')){
      hidden.push(o);o.visible=false;
    }
  }
  function prepare(o){
    if(!o.isMesh||!o.material||prepared.get(o)===o.material||!o.layers.test(camera.layers))return;
    if(o.frustumCulled&&!view.intersectsObject(o))return;
    prepared.set(o,o.material);
    const leaf=Object.create(o);leaf.children=[];batch.children.push(leaf);
  }
  // Draw the actual destination immediately. Only first-use surface shaders
  // get a temporary diffuse finish, with their own colours and night lights.
  function preview(o){
    const m=o.material;
    const overlay=o.userData.groundDetail;
    if(!overlay&&(!o.isMesh||o.isSkinnedMesh||o.isBatchedMesh||!m?.isMeshStandardMaterial||
        m.alphaTest>0||o.name.endsWith('/sign')))return;
    const program=renderer.properties.get(m).currentProgram;
    const compiling=pending.has(m)||(!parallel&&linking.has(program));
    if(!compiling&&program)return;
    if(!o.layers.test(camera.layers))return;
    if(o.frustumCulled&&!view.intersectsObject(o)){
      if(reach&&!reflectionPass&&!overlay&&!compiling&&!waiting.has(m)&&forecast.intersectsObject(o))
        waiting.set(m,{o,priority:2000});
      return;
    }
    if(!compiling&&(!waiting.has(m)||waiting.get(m).priority>=2000)){
      const g=o.geometry;
      if(!overlay&&!g.boundingBox)g.computeBoundingBox();
      // Start one shared glass program before the small local trim. On
      // drivers without parallel compilation its first uniform lookup can
      // otherwise block a walk while the driver is still linking.
      const primeBay=!parallel&&!mobile&&m.userData?.bayLight&&o.userData.campusGrid;
      const priority=primeBay?-3:overlay?(m.isShaderMaterial?-2:12):box.copy(g.boundingBox).applyMatrix4(o.matrixWorld).distanceToPoint(camera.position);
      waiting.set(m,{o,priority});
    }else if(waiting.has(m)&&!overlay&&!reflectionPass){
      // A material shared by many buildings can first appear far away.
      // Schedule it by the nearest visible instance, not traversal order.
      const item=waiting.get(m),g=o.geometry;
      if(item.priority>5&&g.boundingBox){
        const near=box.copy(g.boundingBox).applyMatrix4(o.matrixWorld).distanceToPoint(camera.position);
        if(near<item.priority){item.priority=near;item.o=o}
      }
    }
    // The ground itself is already present. Its overlays have no useful
    // diffuse fallback while their custom programs are being linked.
    if(overlay){hidden.push(o);o.visible=false;return}
    const proxy=previewMaterial(m,m.userData?.bayLight&&!m.map?.image?untextured:previews);
    proxy.color.copy(m.color);proxy.emissive?.copy(m.emissive);
    proxy.emissiveIntensity=m.emissiveIntensity;proxy.opacity=m.opacity;
    if(m.userData?.bayLight){
      if(!proxy.map)proxy.color.setHex(0x999890);
      proxy.emissiveIntensity=proxy.emissiveMap?m.userData.bayLight.value*.78:0;
    }
    exchange(o,proxy);
  }
  const untextured=new WeakMap();
  function previewMaterial(m,cache=previews){
    let proxy=cache.get(m);
    if(!proxy){
      // A temporary translucent finish must not compile two new lighting
      // passes just to cover the time it takes to prepare the real glass.
      const Surface=m.transparent?MeshBasicMaterial:MeshLambertMaterial;
      // Facade vertex colours encode use and seed, not surface colour.
      // Their white emissive is multiplied by a window mask in the final
      // shader. Without the mask the temporary building glows solid white.
      const bay=m.userData?.bayLight;
      proxy=new Surface({vertexColors:bay?false:m.vertexColors,side:DoubleSide,
        ...(bay&&!m.transparent&&m.map&&cache===previews?{map:m.map,emissiveMap:m.emissiveMap??null}:{}),
        ...(m.transparent&&m.map?.image?{map:m.map}:{}),
        transparent:m.transparent,depthWrite:m.depthWrite});
      if(!m.transparent&&m.vertexColors&&!bay)outdoorProxy(proxy);
      proxy.forceSinglePass=true;
      cache.set(m,proxy);
    }
    return proxy;
  }
  function inspect(o){
    if(progressive&&o.userData.campusStatic&&o.parent===scene&&o.matrixWorld.equals(identity)&&
       occlusion.skip(o,view,reach&&forecast))return;
    detail(o);
    if(progressive&&o.visible)preview(o);
    // Warm dormant particle batches only while the arena is nearby.
    // Actual casts and the arena walls always remain immediately visible.
    if(progressive&&o.userData.streamEffects){
      stadium=true;
      for(const child of o.children){
        const m=child.material;
        if(!child.visible&&m?.isShaderMaterial&&!pending.has(m)&&!renderer.properties.get(m).currentProgram)
          waiting.set(m,{o:child,priority:-1});
      }
    }
  }
  // A reflection can see cold surfaces behind the player. Share the queue
  // and temporary swaps with the main pass, using the mirror's own frustum.
  let reflectionPass=false;
  function reflection(lens){
    // The mirror has a different eye and can see behind our blockers.
    occlusion.restore(detail);
    reflectionPass=true;
    view.setFromProjectionMatrix(matrix.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse));
    return preview;
  }
  // Compiling a program doesn't upload its textures. Keep the temporary
  // material until its large maps have crossed to the GPU on separate frames.
  function stageMaps(){
    if(!renderer.initTexture)return;
    for(const m of pending){
      const u=renderer.properties.get(m).uniforms;
      // A single facade can first expose both the entire campus height
      // field and a material scan. Stream those uniforms just like maps.
      for(const t of [m.map,m.normalMap,m.roughnessMap,m.emissiveMap,u?.siteScan?.value,u?.siteMicro?.value,
        u?.pane_heights?.value,u?.windowResponse?.value,u?.bayRooms?.value,u?.bayMineral?.value,u?.bayNoise?.value]){
        if(t?.isTexture&&!t.isRenderTargetTexture&&!t.isVideoTexture&&t.version>0&&
           t.image?.width*t.image?.height>=65536&&t.image.complete!==false&&
           renderer.properties.get(t).__version!==t.version&&!uploads.includes(t))uploads.push(t);
      }
    }
  }
  function stream(target){
    if(linking.size){
      const now=performance.now();
      for(const [program,until] of linking)if(now>=until)linking.delete(program);
    }
    if(delay>0){delay--;return}
    if(uploads.length){
      const t=uploads.pop();
      try{renderer.initTexture(t)}catch(e){console.warn('Texture streaming',e)}
      if(!uploads.length)pending.clear();
      return;
    }
    if(pending.size||!waiting.size||linking.size>=3)return;
    while(waiting.size&&batch.children.length<batchSize){
      let material,nearest;
      for(const [m,item] of waiting){
        if(!nearest||item.priority<nearest.priority){material=m;nearest=item}
      }
      const leaf=Object.create(nearest.o);
      leaf.children=[];leaf.material=material;
      if(nearest.g)leaf.geometry=nearest.g;
      waiting.delete(material);pending.add(material);batch.children.push(leaf);
    }
    const prior=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(target);
      const count=renderer.info?.programs?.length,ticket=epoch;
      renderer.compileAsync(batch,camera,scene).then(()=>{if(ticket===epoch)stageMaps()})
        .catch(e=>console.warn('Material streaming',e))
        .finally(()=>{if(!uploads.length)pending.clear()});
      // Without KHR, Three resolves after 10 ms even if linking still takes
      // another second. Give only newly linked programs a head start. All
      // materials sharing one program can use it together after this grace
      // period. Never block the frame to query the driver's link status.
      if(!parallel&&renderer.info?.programs?.length>count){
        const leaf=batch.children[0],program=renderer.properties.get(leaf.material).currentProgram;
        if(program){
          renderer.getContext().flush();
          const glass=!mobile&&leaf.userData.campusGrid&&leaf.material.userData?.bayLight;
          linking.set(program,performance.now()+(glass?2600:leaf.userData.campusGrid?1550:1100));
        }
      }
    }catch(e){pending.clear();throw e}
    finally{renderer.setRenderTarget(prior)}
  }

  return (target,draw,progress)=>{
    const changed=target!==lastTarget;
    if(changed){prepared=new WeakMap();lastTarget=target}
    const jump=changed||previous.distanceToSquared(camera.position)>50**2;
    const now=performance.now(),dt=(now-lastTime)*.001;
    lastTime=now;reach=0;
    if(jump){
      epoch++;
      if(uploads.length){uploads.length=0;pending.clear()}
    }else if(progressive&&!delay&&!pending.size&&dt>0&&dt<.25){
      lead.subVectors(camera.position,previous);lead.y=0;
      const step=lead.length();
      if(step>dt*.4&&step<3){
        reach=Math.min(mobile?24:48,step/dt);
        destination.copy(camera.position).add(lead.multiplyScalar(reach/step));
      }
    }
    previous.copy(camera.position);
    updateCells();
    const auto=scene.matrixWorldAutoUpdate;
    if(auto){
      // The renderer and shadow pass both skip invisible subtrees. A newly
      // visible root gets its complete transform chain before its first draw.
      scene.updateWorldMatrix(false,false);
      // Baked leaf batches already carry campus coordinates. Even a manual
      // matrix edit or a child attached later must resume normal propagation.
      const same=scene.matrixWorld.equals(identity);
      for(const root of scene.children)if(root.visible){
        if(same&&root.userData.campusStatic&&!root.matrixAutoUpdate&&!root.matrixWorldNeedsUpdate&&
           !root.children.length&&root.matrixWorld.equals(root.matrix))continue;
        root.updateMatrixWorld(true);
      }
    }
    scene.matrixWorldAutoUpdate=false;
    try{
      camera.updateMatrixWorld();
      // Temporal jitter is applied after this traversal. Cover a narrow
      // guard band so a subpixel shift can't draw a cold edge of a building
      // synchronously. Never change the gameplay or picking projection.
      matrix.copy(camera.projectionMatrix);
      if(!mobile){matrix.elements[0]*=.994;matrix.elements[5]*=.994}
      view.setFromProjectionMatrix(matrix.multiply(camera.matrixWorldInverse));
      if(reach){
        forecast.copy(view);
        for(const plane of forecast.planes)plane.constant-=plane.normal.dot(lead);
      }
      // Turns and short movements can expose cold surfaces too. Rebuild
      // only the visible queue in the existing LOD traversal.
      if(jump)delay=changed?18:3;
      waiting.clear();
      reflectionPass=false;
      wallBudget=mobile?6000:16000;
      range=(mobile?92:158)*(1-.09*(lightingBudget.pressure||0));
      stadium=false;
      if(progressive)occlusion.begin();
      scene.traverseVisible(inspect);
      if(jump&&parallel&&(changed||!progressive)){
        scene.traverseVisible(prepare);
        warmShared();
        if(batch.children.length){
          // compileAsync submits the batch before returning; only polling
          // continues asynchronously. Restore live objects immediately.
          const prior=renderer.getRenderTarget();
          try{
            progress?.(.28);
            renderer.setRenderTarget(target);
            return renderer.compileAsync(batch,camera,scene).then(()=>{
              // Three checks link status in compileAsync, but reads uniforms
              // synchronously on first use. Resolve the ready shared programs
              // now, before the driver is busy with streamed facade shaders.
              for(const program of renderer.info?.programs??[]){
                if(program.isReady?.())program.getUniforms?.();
              }
              progress?.(.94);
            });
          }finally{renderer.setRenderTarget(prior)}
        }
      }
      // Upload the previous batch's newly visible textures before issuing
      // more driver work. Canvas uploads may synchronously drain the queue.
      if(progressive)occlusion.hide();
      const result=draw(progressive?reflection:undefined);
      if(progressive&&!changed)stream(target);
      if(stadium&&!jump&&scan<scene.children.length&&performance.now()-now<5)prepareSkyline();
      return result;
    }finally{
      occlusion.restore();
      scene.matrixWorldAutoUpdate=auto;
      batch.children.length=0;
      for(const o of hidden)o.visible=true;
      for(let i=0;i<distant.length;i+=3){
        distant[i].material=distant[i+1];distant[i].geometry=distant[i+2];
      }
      hidden.length=distant.length=0;
    }
  };
}
