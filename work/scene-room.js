import * as T from 'three';
import {GLTFLoader,RoomEnvironment} from './scene-loader.js';
import {inspectGLB,move,maxBytes} from './scene-format.mjs';

export async function createRoom(info,signal){
  let data;
  if(info.embedded){
    const raw=atob(info.embedded);
    data=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);
  }else{
    const url='https://raw.githubusercontent.com/xxsdd/PlayUBC/'+info.revision+'/scenes/'+info.id+'/room.glb';
    const res=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
    if(!res.ok||Number(res.headers.get('content-length'))>maxBytes)throw Error('Scene download unavailable');
    data=new Uint8Array(await res.arrayBuffer());
  }
  inspectGLB(data);
  const hash=await crypto.subtle.digest('SHA-256',data);
  if(Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')!==info.sha256)throw Error('Unexpected scene digest');
  signal?.throwIfAborted();
  const manager=new T.LoadingManager();
  manager.setURLModifier(url=>{if(!url.startsWith('blob:'))throw Error('Embedded images only');return url});
  const gltf=await new GLTFLoader(manager).parseAsync(data.buffer,'');
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.06,320);
  scene.background=new T.Color(0xdbeafa);scene.add(gltf.scene);
  const at=info.spawn.slice(0,2);
  const key=new T.DirectionalLight(0xfff2dc,1.48);
  key.position.set(-9,14,9);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.1,far:65});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1536,1536);key.shadow.normalBias=.024;
  scene.add(new T.HemisphereLight(0xfffaff,0xd6bca7,1.21),key,key.target);
  const geometries=new Set(),materials=new Set(),textures=new Set();
  gltf.scene.traverse(o=>{
    if(!o.isMesh)return;
    geometries.add(o.geometry);
    o.receiveShadow=true;
    o.castShadow=o.geometry.boundingSphere?.radius<3;
    for(const m of [o.material].flat()){
      materials.add(m);for(const k of Object.values(m))if(k?.isTexture)textures.add(k);
    }
  });
  let reflection,disposed=false;
  function render(renderer,aspect,yaw,pitch,bob=0){
    if(!reflection){
      const generator=new T.PMREMGenerator(renderer),env=new RoomEnvironment();
      reflection=generator.fromScene(env,.035);
      scene.environment=reflection.texture;scene.environmentIntensity=.58;
      env.dispose();generator.dispose();
    }
    camera.aspect=aspect;camera.fov=2*Math.atan(1.04/Math.max(1.14,aspect))*180/Math.PI;camera.updateProjectionMatrix();
    camera.position.set(at[0],1.63+bob,at[1]);camera.rotation.set(pitch,yaw-Math.PI,0,'YXZ');
    renderer.setRenderTarget(null);renderer.render(scene,camera);
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    gltf.scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()});
    for(const t of textures){t.dispose();t.image?.close?.()}
    for(const g of geometries)g.dispose();
    for(const m of materials)m.dispose();
    key.shadow.dispose();reflection?.dispose();scene.clear();
  }
  return {info,at,render,dispose,move:(x,z)=>move(info,at,x,z)};
}
