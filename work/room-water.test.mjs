import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {read} from '../tools/scenes.cjs';
import {GLTFLoader} from './scene-loader.js';
import {roomWater} from './room-water.js';
import {createRoom} from './scene-room.js';

function stubBitmaps(t){
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:256,height:256,close(){}});
  t.after(()=>{delete globalThis.self;delete globalThis.createImageBitmap});
}
function shaderOf(material){
  const shader={...T.ShaderLib.standard,uniforms:{}};
  material.onBeforeCompile(shader);
  return shader;
}

test('four actual pool surfaces share a clock and retain the lanes, deck and original texture data',async t=>{
  stubBitmaps(t);
  const {model,room}=read('ubc-aquatic');
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(model).buffer,'');
  assert.equal(roomWater({id:'other'},scene,false),undefined);
  const originals=new Map();
  scene.traverse(m=>{
    if(m.isMesh)originals.set(m,[m.geometry,m.material,m.material.map,m.material.normalMap,m.material.onBeforeCompile]);
  });
  const water=roomWater(room,scene,false);
  const shaders=[],keys=new Set(),sizes=[];
  for(const [m,[geometry,material,map,normalMap,compile]] of originals){
    assert.equal(m.geometry,geometry);
    assert.equal(m.material,material);
    assert.equal(material.map,map);
    assert.equal(material.normalMap,normalMap);
    if(!material.name.startsWith('Water /')){
      assert.equal(material.onBeforeCompile,compile);
      continue;
    }
    assert.equal(normalMap.wrapS,T.RepeatWrapping);
    assert.equal(normalMap.wrapT,T.RepeatWrapping);
    const shader=shaderOf(material);
    keys.add(material.customProgramCacheKey());
    shaders.push(shader);
    sizes.push(shader.uniforms.poolSpan.value.toArray().map(q=>Math.round(q*10)/10));
    assert.match(shader.vertexShader,/transformed\.y\+=.*poolEdge/);
    assert.match(shader.fragmentShader,/textureGrad\(map,bedUV/);
    assert.match(shader.fragmentShader,/normal=normalize\(tbn\*vec3\(slope/);
    assert.doesNotMatch(shader.fragmentShader,/#define LIGHT_POOL/);
  }
  assert.deepEqual(sizes.sort((a,b)=>b[0]-a[0]),[[50,25],[25,18],[15.7,15.8],[5,5]]);
  assert.equal(keys.size,1);
  const clocks=new Set(shaders.map(s=>s.uniforms.poolTime));
  assert.equal(clocks.size,1);
  for(const seconds of [.1,.43,5.2]){
    water.step(seconds);
    for(const clock of clocks)assert.equal(clock.value,seconds);
  }
});

test('mobile pool preview and indoor view update the same uniform with no new render passes',async t=>{
  stubBitmaps(t);
  globalThis.__ubcMobile=true;
  t.after(()=>{delete globalThis.__ubcMobile});
  const {room}=read('ubc-aquatic',true);
  const loaded=await createRoom(room);
  t.after(()=>loaded.dispose());
  let material;
  loaded.scene.traverse(o=>{
    if(o.material?.name.startsWith('Water /'))material=o.material;
  });
  const shader=shaderOf(material);
  assert.match(shader.fragmentShader,/#define LIGHT_POOL/);
  let draws=0;
  const renderer={domElement:new EventTarget(),getContext:()=>({isContextLost:()=>false}),
    extensions:{has:()=>false},getRenderTarget:()=>null,setRenderTarget(){},render(){draws++}};
  const {poolTime}=shader.uniforms;
  const day=loaded.scene.background.clone();
  loaded.preview(renderer,new T.PerspectiveCamera(),false,1);
  assert.ok(poolTime.value>0);
  assert.ok(loaded.scene.background.b<day.b*.25);
  const first=poolTime.value;
  await new Promise(resolve=>setTimeout(resolve,5));
  loaded.render(renderer,16/9,1.8,-.2);
  assert.ok(poolTime.value>first);
  assert.ok(loaded.scene.background.equals(day));
  assert.equal(shaderOf(material).uniforms.poolTime,poolTime);
  assert.equal(draws,2);
});
