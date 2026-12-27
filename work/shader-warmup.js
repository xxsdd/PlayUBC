import {BufferAttribute,BufferGeometry,DynamicDrawUsage,Vector3,Frustum,Matrix4,Sphere,Box3,Group,MeshLambertMaterial,MeshBasicMaterial,MeshDepthMaterial,RGBADepthPacking,BackSide,DoubleSide} from 'three';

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
// Both meshes share vertex buffers. Shadow and colour passes use the same LOD.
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
  for(const k of ['position','normal','color'])if(g.attributes[k])shell.setAttribute(k,g.attributes[k]);
  shell.setIndex(new BufferAttribute(kept.slice(0,n),1));
  shell.boundingSphere=g.boundingSphere;shell.boundingBox=g.boundingBox;
  return shell;
}

// Mesh detail and shader preparation use the same view. Keep the near
// shadow casters, but never compile the whole city just to enter a street.
export function viewScope(renderer,scene,camera,mobile=false){
  const updateCells=viewCells(scene,camera,mobile);
  const bounds=new Sphere(),box=new Box3(),hidden=[],distant=[];
  const outlines=new WeakMap(),finishes=new WeakMap(),facades=new WeakMap();
  const facade=new MeshLambertMaterial({vertexColors:true,side:DoubleSide});
  const previous=new Vector3(Infinity,0,0),view=new Frustum(),matrix=new Matrix4();
  const parallel=renderer.extensions.has('KHR_parallel_shader_compile');
  const progressive=!!(renderer.properties?.get&&renderer.compileAsync);
  const batchSize=parallel&&!mobile?2:1;
  const batch=new Group();
  const previews=new WeakMap(),waiting=new Map(),pending=new Set();
  const linking=new Map();
  const skinDepth=new MeshDepthMaterial({depthPacking:RGBADepthPacking,side:BackSide});
  let delay=0;
  function warmShared(){
    // Canopies and instanced street details can appear all at once on a
    // turn. Prime their shared variants, including the foliage depth pass.
    const seen=new Set();
    scene.traverse(o=>{
      const street=o.isInstancedMesh&&o.material?.isMeshLambertMaterial&&!o.userData.groundDetail;
      if(!o.userData.sharedFoliage&&!o.isSkinnedMesh&&!street&&!o.customDepthMaterial&&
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
    bounds.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
    // Preserve terrain, sky and the skyline. Beyond scan range the full-size
    // facades keep their vertex colours and room lights, without compiling
    // a different surface shader for every block behind the foreground.
    const site=o.userData.surveyShell;
    if(bounds.radius>180&&!site)return;
    const range=mobile?92:158;
    const wall=g.attributes.finishType&&o.name.endsWith('/wall');
    if(bounds.distanceToPoint(camera.position)<range&&!site&&!wall)return;
    if(!g.boundingBox)g.computeBoundingBox();
    // Surveyed exteriors are immutable. Keep their world-space boxes across
    // frames, invalidating on a transform or geometry change.
    let world=box;
    if(site||g.attributes.finishType){
      let cached=facades.get(o);
      if(!cached||cached.g!==g||!cached.matrix.equals(o.matrixWorld)){
        cached={g,matrix:o.matrixWorld.clone(),box:g.boundingBox.clone().applyMatrix4(o.matrixWorld)};
        facades.set(o,cached);
      }
      world=cached.box;
    }else box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    const distance=world.distanceToPoint(camera.position);
    // Keep the actual silhouette in the shadow map behind the player,
    // without submitting sub-window trim for the entire outer cascade.
    if(distance<range&&(!wall||distance<72||view.intersectsBox(world)))return;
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
    }else if(!g.attributes.finishType&&bounds.radius>27){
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
    if(!o.layers.test(camera.layers)||o.frustumCulled&&!view.intersectsObject(o))return;
    if(!compiling&&!waiting.has(m)){
      const g=o.geometry;
      if(!overlay&&!g.boundingBox)g.computeBoundingBox();
      const priority=overlay?(m.isShaderMaterial?-2:12):box.copy(g.boundingBox).applyMatrix4(o.matrixWorld).distanceToPoint(camera.position);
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
    let proxy=previews.get(m);
    if(!proxy){
      // A temporary translucent finish must not compile two new lighting
      // passes just to cover the time it takes to prepare the real glass.
      const Surface=m.transparent?MeshBasicMaterial:MeshLambertMaterial;
      // Facade vertex colours encode use and seed, not surface colour.
      // Their white emissive is multiplied by a window mask in the final
      // shader. Without the mask the temporary building glows solid white.
      const bay=m.userData?.bayLight;
      proxy=new Surface({vertexColors:bay?false:m.vertexColors,side:DoubleSide,
        ...(bay&&!m.transparent&&m.map?.image?{map:m.map,emissiveMap:m.emissiveMap?.image?m.emissiveMap:null}:{}),
        ...(m.transparent&&m.map?.image?{map:m.map}:{}),
        transparent:m.transparent,depthWrite:m.depthWrite});
      proxy.forceSinglePass=true;
      previews.set(m,proxy);
    }
    proxy.color.copy(m.color);proxy.emissive?.copy(m.emissive);
    proxy.emissiveIntensity=m.emissiveIntensity;proxy.opacity=m.opacity;
    if(m.userData?.bayLight){
      if(!proxy.map)proxy.color.setHex(0x999890);
      proxy.emissiveIntensity=proxy.emissiveMap?m.userData.bayLight.value*.78:0;
    }
    exchange(o,proxy);
  }
  function inspect(o){
    detail(o);
    if(progressive&&o.visible)preview(o);
    // Warm dormant particle batches only while the arena is nearby.
    // Actual casts and the arena walls always remain immediately visible.
    if(progressive&&o.userData.streamEffects)for(const child of o.children){
      const m=child.material;
      if(!child.visible&&m?.isShaderMaterial&&!pending.has(m)&&!renderer.properties.get(m).currentProgram)
        waiting.set(m,{o:child,priority:-1});
    }
  }
  // A reflection can see cold surfaces behind the player. Share the queue
  // and temporary swaps with the main pass, using the mirror's own frustum.
  let reflectionPass=false;
  function reflection(lens){
    reflectionPass=true;
    view.setFromProjectionMatrix(matrix.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse));
    return preview;
  }
  function stream(target){
    if(linking.size){
      const now=performance.now();
      for(const [program,until] of linking)if(now>=until)linking.delete(program);
    }
    if(delay>0){delay--;return}
    if(pending.size||!waiting.size||linking.size>=3)return;
    while(waiting.size&&batch.children.length<batchSize){
      let material,nearest;
      for(const [m,item] of waiting){
        if(!nearest||item.priority<nearest.priority){material=m;nearest=item}
      }
      const leaf=Object.create(nearest.o);
      leaf.children=[];leaf.material=material;
      waiting.delete(material);pending.add(material);batch.children.push(leaf);
    }
    const prior=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(target);
      const count=renderer.info?.programs?.length;
      renderer.compileAsync(batch,camera,scene).catch(e=>console.warn('Material streaming',e))
        .finally(()=>pending.clear());
      // Without KHR, Three resolves after 10 ms even if linking still takes
      // another second. Give only newly linked programs a head start. All
      // materials sharing one program can use it together after this grace
      // period. Never block the frame to query the driver's link status.
      if(!parallel&&renderer.info?.programs?.length>count){
        const leaf=batch.children[0],program=renderer.properties.get(leaf.material).currentProgram;
        if(program){
          renderer.getContext().flush();
          linking.set(program,performance.now()+(leaf.userData.campusGrid?1550:1100));
        }
      }
    }catch(e){pending.clear();throw e}
    finally{renderer.setRenderTarget(prior)}
  }

  return (target,draw,progress)=>{
    const changed=target!==lastTarget;
    if(changed){prepared=new WeakMap();lastTarget=target}
    const jump=changed||previous.distanceToSquared(camera.position)>50**2;
    previous.copy(camera.position);
    updateCells();
    const auto=scene.matrixWorldAutoUpdate;
    if(auto){
      // The renderer and shadow pass both skip invisible subtrees. A newly
      // visible root gets its complete transform chain before its first draw.
      scene.updateWorldMatrix(false,false);
      for(const root of scene.children)if(root.visible)root.updateMatrixWorld(true);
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
      // Turns and short movements can expose cold surfaces too. Rebuild
      // only the visible queue in the existing LOD traversal.
      if(jump)delay=changed?18:3;
      waiting.clear();
      reflectionPass=false;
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
      const result=draw(progressive?reflection:undefined);
      if(progressive&&!changed)stream(target);
      return result;
    }finally{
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
