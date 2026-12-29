import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as tick} from 'node:timers/promises';
import {read} from '../tools/scenes.cjs';
import {createRoom} from './scene-room.js';

const {room}=read('nest-pizza',true);
// Run the real GLTF parser and local blob loader. Only stub bitmap decode
// and the GPU, which Node does not supply.
function fakePhone(t,onDecode=()=>{}){
  let active=0,peak=0;
  const images=[];
  globalThis.__ubcMobile=true;
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async(source,options)=>{
    peak=Math.max(peak,++active);
    onDecode();
    await tick();
    active--;
    const image={width:options.resizeWidth??1024,height:options.resizeHeight??256,
      closes:0,close(){this.closes++}};
    images.push(image);
    return image;
  };
  t.after(()=>{delete globalThis.__ubcMobile;delete globalThis.self;delete globalThis.createImageBitmap});
  return {images,get peak(){return peak}};
}

test('phone limits concurrent decoders, reuses shadow, releases GPU but keeps pixels across context loss',async t=>{
  const counters=fakePhone(t);
  const active=await createRoom(room);
  const canvas=new EventTarget();
  let key;
  const shadows=new Set(),disposed=new Set();
  const renderer={domElement:canvas,getContext:()=>({isContextLost:()=>false}),extensions:{has:()=>false},
    setRenderTarget(){},render(scene){
      key=scene.children.find(o=>o.isDirectionalLight);
      scene.traverse(o=>{
        if(!o.isMesh||!o.castShadow)return;
        assert.ok(o.customDepthMaterial?.isMeshDepthMaterial);
        if(!shadows.has(o.customDepthMaterial)){
          shadows.add(o.customDepthMaterial);
          o.customDepthMaterial.addEventListener('dispose',e=>disposed.add(e.target));
        }
      });
    }};
  active.render(renderer,1,0,0);
  assert.ok(shadows.size>0);
  assert.equal(key.shadow.autoUpdate,false);
  assert.equal(key.shadow.mapSize.x,512);
  key.shadow.needsUpdate=false;
  active.render(renderer,1,1,0);
  assert.equal(key.shadow.needsUpdate,false);
  canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(disposed.size,shadows.size);
  assert.equal(key.shadow.needsUpdate,true);
  assert.ok(counters.images.some(i=>i.width===512&&i.height===128&&!i.closes));
  active.render(renderer,1,2,0);
  disposed.clear();
  active.dispose();active.dispose();
  assert.equal(disposed.size,shadows.size);
  key.shadow.needsUpdate=false;
  canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(key.shadow.needsUpdate,false);
  assert.equal(counters.peak,2);
  assert.ok(counters.images.every(i=>i.closes===1));
});

test('leaving during decode cancels queued work and closes in-flight images',async t=>{
  const abort=new AbortController();
  const counters=fakePhone(t,()=>abort.abort());
  await assert.rejects(createRoom(room,abort.signal),{name:'AbortError'});
  assert.ok(counters.images.length>0&&counters.images.length<=2);
  assert.ok(counters.images.every(i=>i.closes===1));
  await assert.rejects(createRoom({...room,embedded:'bad'},abort.signal),{name:'AbortError'});
});

test('WebKit resize fallback retains the small surface through context loss, releasing it on exit',async t=>{
  const counters=fakePhone(t);
  const decode=globalThis.createImageBitmap,canvases=[];
  globalThis.createImageBitmap=source=>decode(source,{});
  globalThis.document={createElement(tag){
    assert.equal(tag,'canvas');
    const surface={getContext:()=>({drawImage(source,x,y,w,h){
      assert.equal(source.closes,0);
      assert.deepEqual([w,h],[512,128]);
    }})};
    canvases.push(surface);
    return surface;
  }};
  t.after(()=>{delete globalThis.document});
  const active=await createRoom(room);
  assert.ok(canvases.length>0);
  assert.ok(counters.images.every(i=>i.closes===1));
  const canvas=new EventTarget();
  active.render({domElement:canvas,getContext:()=>({isContextLost:()=>false}),
    extensions:{has:()=>false},setRenderTarget(){},render(){}},1,0,0);
  canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.ok(canvases.every(c=>c.width===512&&c.height===128));
  active.dispose();
  assert.ok(canvases.every(c=>c.width===1&&c.height===1));
});
