import * as T from 'three';
import {GLTFLoader,RoomEnvironment} from './scene-loader.js';
import {inspectGLB,move,maxBytes} from './scene-format.mjs';
import {handheldHDR,lightingBudget} from './lighting-budget.js';
import {isPhone} from './quality.mjs';
import {compactRoomAttributes} from './mobile-attributes.js';
import {compactMobileGym} from './mobile-gym.js';
import {bakeIndex,roomFinish,roomPacing,roomTier,roomVolume} from './room-finish.js';
import {addRoomDetails} from './room-details.js';
import {addRoomSurfaces,prepareRoomSurfaces} from './room-surfaces.js';
import {roomLife} from './room-life.js';
import {flightVestibule} from './entry-portals.js';
import {roomFlight} from './room-flight.js';
import {roomWater} from './room-water.js';

const scaledCanvases=new WeakSet();
async function shrink(texture){
  const image=texture.image;
  const scale=512/Math.max(image.width,image.height);
  if(scale>=1)return;
  const width=Math.max(1,Math.round(image.width*scale)),height=Math.max(1,Math.round(image.height*scale));
  let small;
  if(typeof createImageBitmap==='function'){
    try{
      small=await createImageBitmap(image,{resizeWidth:width,resizeHeight:height,
        colorSpaceConversion:'none',premultiplyAlpha:'none'});
    }catch{} // Some WebKit versions reject bitmap input or ignore resize.
  }
  if(small?.width!==width||small?.height!==height){
    if(small!==image)small?.close?.();
    if(typeof document==='undefined')return;
    small=document.createElement('canvas');
    small.width=width;small.height=height;
    const ctx=small.getContext('2d');
    if(!ctx)return;
    try{ctx.drawImage(image,0,0,width,height)}
    catch{small.width=small.height=1;return}
    scaledCanvases.add(small);
  }
  texture.image=small;
  image.close?.();
}
function phoneTextures(parser,signal){
  // Limit a pack's 24 million source pixels to two concurrent decodes.
  // Keep the queue local so a stalled decode cannot block the next room.
  const decoders=[Promise.resolve(),Promise.resolve()];
  // Different samplers can share a Three.Source. Resize and close it once.
  const resized=new WeakMap();
  return {name:'PlayUBCPhoneTextures',loadTexture(index){
    const job=decoders.shift().then(async()=>{
      if(signal?.aborted)return null;
      const texture=await parser.loadTexture(index);
      if(texture&&!signal?.aborted){
        if(!resized.has(texture.source))resized.set(texture.source,shrink(texture));
        await resized.get(texture.source);
      }
      return texture;
    });
    // The queue must never keep the last room's texture alive.
    decoders.push(job.then(()=>{},()=>{}));
    return job;
  }};
}

// inspectGLB has already checked the single embedded BIN, view bounds and
// static accessors. Pass Three the JSON so it doesn't first copy the whole BIN.
function parseRoomModel(loader,data,signal,mobile){
  const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
  const end=20+view.getUint32(12,true);
  const json=JSON.parse(new TextDecoder().decode(data.subarray(20,end)));
  const images=new Set((json.images||[]).map(image=>image.bufferView));
  for(const accessor of json.accessors)images.delete(accessor.bufferView);
  if(mobile)loader.register(parser=>phoneTextures(parser,signal));
  loader.register(()=>({name:'PlayUBCRoomViews',loadBufferView(index){
    const {byteOffset=0,byteLength}=json.bufferViews[index];
    const start=end+8+byteOffset;
    // Three immediately wraps image views in a Blob. Geometry needs its own
    // zero-based ArrayBuffer so the live mesh cannot keep the entire pack.
    if(images.has(index))return Promise.resolve(data.subarray(start,start+byteLength));
    const offset=data.byteOffset+start;
    return Promise.resolve(data.buffer.slice(offset,offset+byteLength));
  }}));
  return loader.parseAsync(json,'');
}

// Read directly into the final allocation. In particular, never collect a
// second full copy of a decompressed room on a memory-constrained device.
async function fetchPacked(entry,options){
  if(Array.isArray(entry)&&typeof entry[0]==='string'&&/^\/game\/[a-f0-9]{24}\.bin$/.test(entry[0])&&
     Number.isSafeInteger(entry[1])&&entry[1]>=32&&entry[1]<=maxBytes&&typeof DecompressionStream==='function'){
    try{
      const res=await fetch(entry[0],options);
      if(res.ok&&res.body){
        const reader=res.body.pipeThrough(new DecompressionStream('gzip')).getReader();
        const data=new Uint8Array(entry[1]);
        let offset=0;
        for(;;){
          const {value,done}=await reader.read();
          if(done)break;
          if(offset+value.length>data.length){
            await reader.cancel();
            throw Error('Room exceeds catalog size');
          }
          data.set(value,offset);offset+=value.length;
        }
        if(offset===data.length)return data;
      }
    }catch{
      // A stale tab may be missing an asset after a subsequent Pages deploy.
      options.signal?.throwIfAborted();
    }
  }
  options.signal?.throwIfAborted();
}

async function downloadRoom(info,signal,mobile){
  const options={signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'};
  // Select only derivatives of this reviewed model. The Studio catalog can
  // point at a newer revision than the currently cached Pages document.
  const small=mobile&&globalThis.__ubcMobileRoomPacks?.[info.sha256];
  if(Array.isArray(small)&&typeof small[2]==='string'&&/^[a-f0-9]{64}$/.test(small[2])){
    const data=await fetchPacked(small,options);
    if(data)return {data,digest:small[2]};
  }
  const data=await fetchPacked(globalThis.__ubcRoomPacks?.[info.sha256],options);
  if(data)return {data,digest:info.sha256};
  signal?.throwIfAborted();
  const url='https://raw.githubusercontent.com/xxsdd/PlayUBC/'+info.revision+'/scenes/'+info.id+'/room.glb';
  const res=await fetch(url,options);
  if(!res.ok||Number(res.headers.get('content-length'))>maxBytes)throw Error('Scene download unavailable');
  return {data:new Uint8Array(await res.arrayBuffer()),digest:info.sha256};
}

// Return only the scene. Retaining the GLTF parser also retains the raw GLB,
// the backing buffer copies, material dependencies and source texture cache.
async function loadModel(info,signal,mobile,detailed){
  signal?.throwIfAborted();
  let data,digest=info.sha256;
  if(info.embedded){
    if(Uint8Array.fromBase64)data=Uint8Array.fromBase64(info.embedded);
    else{
      const raw=atob(info.embedded);
      data=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);
    }
  }else{
    ({data,digest}=await downloadRoom(info,signal,mobile));
  }
  signal?.throwIfAborted();
  inspectGLB(data);
  const hash=await crypto.subtle.digest('SHA-256',data);
  if(Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')!==digest)throw Error('Unexpected scene digest');
  signal?.throwIfAborted();
  const manager=new T.LoadingManager();
  manager.setURLModifier(url=>{if(!url.startsWith('blob:'))throw Error('Embedded images only');return url});
  // Three revokes successful blob loads but the error path still owns a URL.
  manager.onError=url=>{if(url.startsWith('blob:'))URL.revokeObjectURL(url)};
  const loader=new GLTFLoader(manager);
  const {scene,parser}=await parseRoomModel(loader,data,signal,mobile);
  const index=bakeIndex(parser.json);
  const bake=!mobile&&!signal?.aborted&&index!==undefined?await parser.getDependency('texture',index):null;
  if(bake){
    bake.wrapS=bake.wrapT=T.ClampToEdgeWrapping;
    bake.colorSpace=T.NoColorSpace;
    bake.anisotropy=4;
  }
  const spec=detailed&&!signal?.aborted&&roomVolume(parser.json);
  const texture=spec?await parser.getDependency('texture',spec.texture):null;
  if(texture){
    texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;
    texture.minFilter=texture.magFilter=T.LinearFilter;
    texture.generateMipmaps=false;
    texture.colorSpace=T.NoColorSpace;
  }
  const glazed=parser.json.materials?.some(m=>/^window glass$/i.test(m.name));
  return {model:scene,bake,glazed,probes:texture?{texture,height:spec.height}:null};
}

export async function createRoom(info,signal){
  const mobile=!!globalThis.__ubcMobile||(typeof matchMedia==='function'&&isPhone());
  const pace=roomPacing();
  const detailed=roomTier(mobile,lightingBudget,true)===2;
  const {model,bake,glazed,probes}=await loadModel(info,signal,mobile,detailed);
  // The original Beaty placard intersects the case rail. Move only that
  // unlit quad, before both mobile compaction and desktop case dressing.
  if(info.id==='beaty-museum'){
    const nameplate=model.children.find(o=>o.material?.isMeshBasicMaterial&&o.material.map&&
      o.geometry.attributes.position.count===4&&Math.abs(o.position.x+6.85)<.001&&
      Math.abs(o.position.y-2.3)<.001&&Math.abs(o.position.z+12.8)<.001);
    if(nameplate){nameplate.position.x=-6.615;nameplate.updateMatrix()}
  }
  if(mobile&&info.id==='rec-north'&&!signal?.aborted)compactMobileGym(model);
  if(detailed&&!signal?.aborted)await prepareRoomSurfaces(model,signal);
  const water=roomWater(info,model,mobile);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.06,320);
  const outsideSky=new T.Color(0xdbeafa);
  scene.background=outsideSky;scene.add(model);
  const at=info.spawn.slice(0,2);
  const key=new T.DirectionalLight(0xfff2dc,1.48);
  key.position.set(-9,14,9);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.1,far:65});
  key.shadow.camera.updateProjectionMatrix();
  const size=mobile?512:1536;
  key.shadow.mapSize.set(size,size);key.shadow.normalBias=.024;
  // The room format permits static geometry only. Camera movement does not
  // change this shadow, so render it once per graphics context.
  key.shadow.autoUpdate=false;key.shadow.needsUpdate=true;
  const fill=new T.HemisphereLight(0xfffaff,0xd6bca7,1.21);
  scene.add(fill,key,key.target);
  const geometries=new Set(),materials=new Set(),textures=new Set(),depths=new Map();
  // A distant daylight dome makes high glazing and roof lights readable.
  // Keep it outside the model so it cannot catch shadows or block flight.
  if(glazed&&!mobile){
    const shell=new T.SphereGeometry(218,32,20);
    const colors=[],sky=new T.Color(),haze=new T.Color(0xe2ecf1),blue=new T.Color(0x5594cf);
    for(let i=0;i<shell.attributes.position.count;i++){
      const altitude=shell.attributes.position.getY(i)/218;
      sky.copy(haze).lerp(blue,Math.sqrt(Math.max(0,altitude)));
      colors.push(sky.r,sky.g,sky.b);
    }
    shell.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const skyMat=new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,name:'Exterior sky'});
    geometries.add(shell);materials.add(skyMat);scene.add(new T.Mesh(shell,skyMat));
  }
  if(detailed&&!signal?.aborted){
    addRoomSurfaces(model,textures);
    addRoomDetails(info,model);
  }
  model.traverse(o=>{
    if(!o.isMesh)return;
    geometries.add(o.geometry);
    o.receiveShadow=!/^(Outdoor|Exterior) /i.test(o.material.name);
    if(/^window glass$/i.test(o.material.name)){
      Object.assign(o.material,{transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
        roughness:.085,metalness:0,opacity:Math.min(.16,o.material.opacity),envMapIntensity:1.45});
    }
    o.castShadow=o.receiveShadow&&o.geometry.boundingSphere?.radius<3&&!o.material.isMeshBasicMaterial&&
      (!o.material.transparent||o.material.alphaTest>0);
    // The renderer reuses its default shadow material across scenes. Its
    // uniforms must not retain a room bitmap after we close it on exit.
    if(o.castShadow){
      if(!depths.has(o.material)){
        const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
        depths.set(o.material,depth);
        materials.add(depth);
      }
      o.customDepthMaterial=depths.get(o.material);
    }
    for(const m of [o.material].flat()){
      materials.add(m);for(const k of Object.values(m))if(k?.isTexture)textures.add(k);
    }
  });
  if(mobile)for(const geometry of geometries)compactRoomAttributes(geometry);
  if(bake)textures.add(bake);
  if(!mobile)for(const texture of textures)texture.anisotropy=4;
  if(probes)textures.add(probes.texture);
  const life=detailed&&!signal?.aborted?roomLife(info):null;
  if(life){scene.add(life.group);life.group.visible=false}
  const surroundings=[],skyMaterials=new Map();
  scene.traverse(o=>{
    if(!o.isMesh||!/^(Outdoor|Exterior) /i.test(o.material.name))return;
    surroundings.push(o);
    if(o.material.color)skyMaterials.set(o.material,o.material.color.clone());
  });
  const daylightSky=outsideSky.clone(),nightSky=new T.Color(0x313c55);
  let skyPhase=0;
  let reflection,canvas,finish,disposed=false,campus=null;
  // Detach Three's old GPU dispose handlers while the context is lost.
  // After restoration those handles belong to a different context. Keep
  // source pixels and geometry data for re-upload on the next render.
  function releaseGraphics(){
    finish?.dispose();finish=null;
    if(!disposed)life?.group.traverse(o=>o.skeleton?.dispose());
    model.traverse(o=>{if(o.isInstancedMesh)o.dispose()});
    for(const t of textures)t.dispose();
    for(const g of geometries)g.dispose();
    for(const m of materials)m.dispose();
    scene.environment=null;
    reflection?.dispose();reflection=null;
    key.shadow.dispose();key.shadow.map=key.shadow.mapPass=null;
    key.shadow.needsUpdate=true;
  }
  function illuminate(renderer){
    water?.step(performance.now()*.001);
    if(disposed||renderer.getContext().isContextLost())return;
    if(!canvas){
      canvas=renderer.domElement;
      canvas.addEventListener('webglcontextlost',releaseGraphics);
    }
    if(!reflection&&handheldHDR(renderer)){
      const generator=new T.PMREMGenerator(renderer),env=probes?scene:new RoomEnvironment();
      const shadow=renderer.shadowMap?.enabled;
      try{
        if(probes){
          if(renderer.shadowMap)renderer.shadowMap.enabled=false;
          if(life)life.group.visible=false;
          const position=new T.Vector3(info.spawn[0],1.65,info.spawn[1]);
          reflection=generator.fromScene(scene,.025,.08,160,{size:128,position});
        }else reflection=generator.fromScene(env,.035,.1,100,{size:mobile?64:256});
        scene.environment=reflection.texture;scene.environmentIntensity=probes?.84:.58;
      }finally{
        // RoomEnvironment.dispose() releases geometry and materials only.
        // Its six-box InstancedMesh owns a separate GPU matrix buffer.
        if(renderer.shadowMap)renderer.shadowMap.enabled=shadow;
        if(env!==scene){
          env.traverse(o=>{if(o.isInstancedMesh)o.dispose()});
          env.dispose();
        }
        generator.dispose();
      }
    }
  }
  function prepareLighting(renderer,night,approach){
    // Installed lighting stays on after sunset. Only the window light and
    // skylight component follow the campus sun, on both sides of the door.
    key.intensity=1.48-.94*night;
    fill.intensity=1.21-.19*night;
    // Handsets and lower tiers may see the inexpensive backdrop through
    // upper windows. It must follow dusk even without a live campus view.
    if(skyPhase!==night){
      outsideSky.copy(daylightSky).lerp(nightSky,night);
      for(const [material,day] of skyMaterials){
        material.color.copy(day).multiplyScalar(1-.925*night);
      }
      skyPhase=night;
    }
    illuminate(renderer);
    const request=roomTier(mobile,lightingBudget,renderer.extensions.has('EXT_color_buffer_float'));
    const tier=approach?request:pace(performance.now(),request);
    if(finish&&finish.tier!==tier){finish.dispose();finish=null}
    if(life)life.group.visible=false;
    if(tier&&!finish)finish=roomFinish(info,bake,tier,renderer,scene,probes);
    if(life&&tier===2){life.group.visible=true;life.step(performance.now()*.001)}
    return tier;
  }
  function preview(renderer,eye,backdrop,night=0){
    enableFlight();
    const output=renderer.getRenderTarget();
    const tier=prepareLighting(renderer,night,true);
    const fallback=scene.background,auto=renderer.autoClear;
    try{
      if(backdrop){
        for(const m of surroundings)m.visible=false;
        scene.background=null;
      }
      if(tier){
        finish.render(scene,eye,output,backdrop,1-night);
        return true;
      }
      if(backdrop){backdrop();renderer.autoClear=false;renderer.clearDepth()}
      renderer.render(scene,eye);
      return false;
    }finally{
      if(backdrop)for(const m of surroundings)m.visible=true;
      renderer.autoClear=auto;scene.background=fallback;
    }
  }
  function render(renderer,aspect,yaw,pitch,bob=0,fov,night=0){
    if(disposed||renderer.getContext().isContextLost())return;
    const tier=prepareLighting(renderer,night,false);
    camera.aspect=aspect;camera.fov=fov??2*Math.atan(1.04/Math.max(1.14,aspect))*180/Math.PI;camera.updateProjectionMatrix();
    camera.position.set(at[0],1.63+bob,at[1]);camera.rotation.set(pitch,yaw-Math.PI,0,'YXZ');
    // The campus is already projected from this eye. Keep the backdrop
    // out of reflection capture, daylight baking and the next street pass.
    const fallback=scene.background;
    if(campus){
      for(const m of surroundings)m.visible=false;
      scene.background=campus;
    }
    try{
      if(tier)finish.render(scene,camera,null,null,1-night);
      else{renderer.setRenderTarget(null);renderer.render(scene,camera)}
    }finally{
      if(campus){
        scene.background=fallback;
        for(const m of surroundings)m.visible=true;
      }
    }
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    canvas?.removeEventListener('webglcontextlost',releaseGraphics);
    releaseGraphics();
    life?.dispose();
    const images=new Set(Array.from(textures,t=>t.image));
    for(const image of images){
      if(scaledCanvases.has(image))image.width=image.height=1;
      else image?.close?.();
    }
    scene.clear();
  }
  if(signal?.aborted){dispose();signal.throwIfAborted()}
  let flight,vestibule;
  function enableFlight(){
    if(vestibule||disposed)return;
    vestibule=flightVestibule(info);
    if(!vestibule)return;
    for(const m of vestibule.children){
      geometries.add(m.geometry);materials.add(m.material);
    }
    model.add(vestibule);
  }
  function fly(...args){
    flight??=roomFlight(model,info,at);
    return flight(...args);
  }
  return {info,at,render,dispose,scene,enableFlight,fly,illuminate,preview,
    setCampus(texture){campus=texture},glazed,move:(x,z)=>move(info,at,x,z)};
}
