import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {roomPacks} from './cloudflare/build.cjs';
import {read} from '../tools/scenes.cjs';
import {maxBytes} from './scene-format.mjs';
import {GLTFLoader} from './scene-loader.js';
import {createRoom} from './scene-room.js';

const {model,room}=read('nest-pizza',true);

// Exercise the installed Three parser and blob URLs. Compare the exact bytes
// received by the bitmap decoder, mesh positions, indices and instances.
async function fingerprint(info){
  const active=await createRoom(info);
  const hash=createHash('sha256');
  try{
    active.render({domElement:new EventTarget(),getContext:()=>({isContextLost:()=>false}),
      extensions:{has:()=>false},setRenderTarget(){},render(scene){
        scene.traverse(o=>{
          if(!o.isMesh)return;
          for(const a of [o.geometry.attributes.position,o.geometry.index,o.instanceMatrix]){
            if(a)hash.update(a.array);
          }
          hash.update(o.material.map?.image.digest||'-');
        });
      }},1,0,0);
    return hash.digest('hex');
  }finally{active.dispose()}
}

test('phone decodes validated views without copying the whole BIN or image-only views',async t=>{
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async blob=>({width:1,height:1,close(){},
    digest:createHash('sha256').update(new Uint8Array(await blob.arrayBuffer())).digest('hex')});
  t.after(()=>{delete globalThis.self;delete globalThis.createImageBitmap;delete globalThis.__ubcMobile});
  const desktop=await fingerprint(room);
  globalThis.__ubcMobile=true;
  const bytes=Uint8Array.from(model);
  const parse=t.mock.method(GLTFLoader.prototype,'parseAsync');
  const end=20+model.readUInt32LE(12);
  const json=JSON.parse(model.subarray(20,end));
  const images=new Set(json.images.map(image=>image.bufferView));
  for(const a of json.accessors)images.delete(a.bufferView);
  const native=globalThis.fetch;
  let requests=0;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    if(url.startsWith('blob:'))return native(url,options);
    requests++;
    assert.equal(url,'https://raw.githubusercontent.com/xxsdd/PlayUBC/main/scenes/nest-pizza/room.glb');
    assert.equal(options.credentials,'omit');
    assert.equal(options.redirect,'error');
    assert.equal(options.referrerPolicy,'no-referrer');
    return {ok:true,headers:new Headers(),arrayBuffer:async()=>bytes.buffer};
  });
  assert.equal(await fingerprint({...room,embedded:undefined}),desktop);
  assert.equal(requests,1);
  const call=parse.mock.calls[0];
  assert.deepEqual(call.arguments[0].buffers,json.buffers);
  // Check the views before Blob's own mandatory copy. Counting .slice calls
  // would also count Node's internal Blob implementation.
  const {parser}=await call.result;
  for(const [i,view] of json.bufferViews.entries()){
    const loaded=await parser.getDependency('bufferView',i);
    assert.equal(loaded.byteLength,view.byteLength);
    const start=end+8+(view.byteOffset||0);
    if(!images.has(i)){
      assert.ok(loaded instanceof ArrayBuffer);
      assert.notEqual(loaded,bytes.buffer);
      assert.equal(Buffer.compare(Buffer.from(loaded),model.subarray(start,start+view.byteLength)),0);
    }else{
      assert.equal(loaded.buffer,bytes.buffer);
      assert.equal(loaded.byteOffset,start);
    }
  }
});

test('phone rejects oversized, malformed and mismatched rooms before invoking Three',async t=>{
  globalThis.__ubcMobile=true;
  t.after(()=>{delete globalThis.__ubcMobile});
  const parse=t.mock.method(GLTFLoader.prototype,'parseAsync');
  t.mock.method(globalThis,'fetch',async()=>({ok:true,headers:new Headers({'content-length':String(maxBytes+1)})}));
  await assert.rejects(createRoom({...room,embedded:undefined}),/Scene download unavailable/);
  await assert.rejects(createRoom({...room,embedded:Buffer.alloc(64).toString('base64')}),/Invalid GLB/);
  await assert.rejects(createRoom({...room,sha256:'0'.repeat(64)}),/Unexpected scene digest/);
  assert.equal(parse.mock.callCount(),0);
});

test('hosted packs round-trip and recover from missing or partial assets on either tier',async t=>{
  const key='/game/'+'1'.repeat(24)+'.bin';
  let packed;
  const index=roomPacks([room],(data,ext)=>{assert.equal(ext,'bin');packed=data;return key});
  assert.deepEqual(index[room.sha256],[key,model.length]);
  assert.deepEqual(gunzipSync(packed),model);
  assert.throws(()=>roomPacks([{...room,sha256:'0'.repeat(64)}]),/changed during build/);
  const native=globalThis.fetch,online={...room,embedded:undefined};
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async blob=>({width:1,height:1,close(){},
    digest:createHash('sha256').update(new Uint8Array(await blob.arrayBuffer())).digest('hex')});
  t.after(()=>{
    delete globalThis.self;delete globalThis.createImageBitmap;
    delete globalThis.__ubcRoomPacks;delete globalThis.__ubcMobile;
  });
  const raw='https://raw.githubusercontent.com/xxsdd/PlayUBC/main/scenes/'+room.id+'/room.glb';
  let response,calls;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    if(url.startsWith('blob:'))return native(url,options);
    calls.push(url);
    if(url===key)return response();
    assert.equal(url,raw);
    return new Response(model);
  });
  for(const phone of [false,true]){
    globalThis.__ubcMobile=phone;
    const baseline=await fingerprint(room);
    for(const [registry,serve,expected] of [
      [index,()=>new Response(packed),[key]],
      [{},null,[raw]],
      [index,()=>new Response(null,{status:404}),[key,raw]],
      [index,()=>new Response(packed.subarray(0,33)),[key,raw]],
      [index,()=>new Response(gzipSync(model.subarray(0,64))),[key,raw]],
      [{[room.sha256]:[key,64]},()=>new Response(packed),[key,raw]]
    ]){
      globalThis.__ubcRoomPacks=registry;response=serve;calls=[];
      assert.equal(await fingerprint(online),baseline);
      assert.deepEqual(calls,expected);
    }
  }
  globalThis.__ubcRoomPacks=index;
  const abort=new AbortController();
  response=()=>{abort.abort();throw abort.signal.reason};calls=[];
  await assert.rejects(createRoom(online,abort.signal),{name:'AbortError'});
  assert.deepEqual(calls,[key]);
  const wrong='a'.repeat(64);
  globalThis.__ubcRoomPacks={[wrong]:[key,model.length]};
  response=()=>new Response(packed);calls=[];
  await assert.rejects(createRoom({...online,sha256:wrong}),/Unexpected scene digest/);
  assert.deepEqual(calls,[key]);
});

test('phone selects a validated derivative, desktop and offline still use originals',async t=>{
  const {room:original}=read('old-aud',true);
  const online={...original,embedded:undefined};
  const key='/game/'+'2'.repeat(24)+'.bin',fallback='/game/'+'3'.repeat(24)+'.bin';
  let phone,full;
  const registry=roomPacks([online],bytes=>{phone=bytes;return key},true);
  globalThis.__ubcRoomPacks=roomPacks([online],bytes=>{full=bytes;return fallback});
  globalThis.__ubcMobileRoomPacks=registry;
  const entry=registry[online.sha256];
  assert.notEqual(entry[2],online.sha256);
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  t.after(()=>{
    delete globalThis.self;delete globalThis.createImageBitmap;delete globalThis.__ubcMobile;
    delete globalThis.__ubcMobileRoomPacks;delete globalThis.__ubcRoomPacks;
  });
  const parse=t.mock.method(GLTFLoader.prototype,'parseAsync');
  const native=globalThis.fetch,calls=[];
  let serve=()=>new Response(phone);
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    if(url.startsWith('blob:'))return native(url,options);
    calls.push(url);
    if(url===key)return serve();
    assert.equal(url,fallback);
    return new Response(full);
  });
  async function check(info,expected,hasBake){
    const active=await createRoom(info);
    active.dispose();
    assert.deepEqual(calls.splice(0),expected);
    const json=parse.mock.calls.at(-1).arguments[0];
    assert.equal(!!json.scenes[0].extras?.playubcIrradiance,hasBake);
  }
  globalThis.__ubcMobile=true;
  await check(online,[key],false);
  await check(original,[],true);
  globalThis.__ubcMobile=false;
  await check(online,[fallback],true);
  globalThis.__ubcMobile=true;
  serve=()=>new Response(null,{status:404});
  await check(online,[key,fallback],true);
  serve=()=>new Response(phone);
  registry[online.sha256]=[key,entry[1]-1,entry[2]];
  await check(online,[key,fallback],true);
  registry[online.sha256]=['https://example.org/'+key,entry[1],entry[2]];
  await check(online,[fallback],true);
  const count=parse.mock.callCount();
  registry[online.sha256]=[key,entry[1],'a'.repeat(64)];
  await assert.rejects(createRoom(online),/Unexpected scene digest/);
  assert.deepEqual(calls.splice(0),[key]);
  registry[online.sha256]=entry;
  const abort=new AbortController();
  serve=()=>{abort.abort();throw abort.signal.reason};
  await assert.rejects(createRoom(online,abort.signal),{name:'AbortError'});
  assert.deepEqual(calls,[key]);
  assert.equal(parse.mock.callCount(),count);
});
