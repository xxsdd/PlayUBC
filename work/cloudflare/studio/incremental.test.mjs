import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import service,{Releases} from './worker.mjs';
import {pack} from './pack.mjs';
import {describe,upload} from './upload.mjs';
import {previewBytes,streamBytes} from './limits.mjs';

function fixture(){
  const db=new DatabaseSync(':memory:');
  const key=randomBytes(32).toString('hex');
  const env={OWNER_HASH:createHash('sha256').update(key).digest('hex'),WRITE_LIMIT:{limit:async()=>({success:true})}};
  const store=new Releases({storage:{sql:{exec:(sql,...args)=>db.prepare(sql).all(...args)}}},env);
  env.STORE={get:()=>store,idFromName:id=>id};
  const origin='https://studio.example';
  const traffic=[];
  async function send(path,data,token=key){
    const headers={Origin:origin,Authorization:'Bearer '+token};
    const req=new Request(origin+path,{method:data?'POST':'GET',body:data instanceof FormData?data:JSON.stringify(data),headers});
    if(data){
      const size=(await req.clone().arrayBuffer()).byteLength;
      if(path==='/api/blocks')traffic.push(size);
      req.headers.set('Content-Length',size);
    }
    return service.fetch(req,env);
  }
  async function request(path,data){
    const res=await send('/api/'+path,data);
    assert.equal(res.status,200,path);
    return res.json();
  }
  return {traffic,request,store,send};
}

test('stream large previews, reuse unchanged scenery, reopen and restore whole versions',async()=>{
  const {traffic,request,store,send}=fixture();
  const original={};
  for(let i=0;i<28;i++)original['hall'+i+'.js']=randomBytes(35000).toString('base64');
  const desktop=randomBytes(960000),mobile=randomBytes(970000);
  const make=files=>pack({src:JSON.stringify(files),desktop,mobile});
  const first=make(original);
  const {id}=await upload(request,0,first);
  assert.ok(traffic.length>1&&traffic.every(n=>n<previewBytes));
  assert.ok(first.every(([,data])=>data.length>850000));
  assert.equal(store.head().version,0);
  for(const [name,expected] of first){
    const res=await send(name==='src'?'/api/source/'+id:'/build/'+id+'/'+name);
    assert.deepEqual(new Uint8Array(await res.arrayBuffer()),expected);
  }
  await request('publish',{version:0,id});
  traffic.length=0;
  const next={...original,'hall7.js':original['hall7.js']+' edited'};
  const second=await upload(request,1,make(next));
  assert.equal(traffic.length,1);
  assert.ok(traffic[0]<60000);
  await request('publish',{version:1,id:second.id});
  const read=async key=>JSON.parse(gunzipSync(new Uint8Array(await (await send('/api/source/'+key)).arrayBuffer())));
  assert.deepEqual(await read(second.id),next);
  assert.equal((await request('restore',{revision:1,version:2})).id,id);
  traffic.length=0;
  const unused=await upload(request,3,first);
  assert.equal(traffic.length,0);
  store.db.exec('UPDATE builds SET created=0');
  await upload(request,3,first);
  assert.equal((await send('/api/source/'+unused.id)).status,404);
  assert.deepEqual(await read(id),original);
  assert.deepEqual(await read(second.id),next);
});

test('incomplete, expired, stale or corrupt stages never become readable builds',async()=>{
  const {request,send,store}=fixture();
  const packed=pack({src:JSON.stringify({'a.js':'code'}),desktop:randomBytes(900),mobile:randomBytes(400)});
  const {parts,blocks}=await describe(packed);
  const version=0;
  const {id,missing}=await request('stage',{version,parts});
  const post=(path,data,token)=>send('/api/'+path,data,token).then(r=>r.status);
  assert.equal(await post('complete',{version,id}),409);
  assert.equal(await post('publish',{version,id}),403);
  assert.equal((await send('/build/'+id+'/desktop')).status,404);
  const form=new FormData();
  form.set('version','0');form.set('id',id);
  const key=missing[0];
  form.set(key,new Blob([randomBytes(blocks.get(key).length)]));
  assert.equal(await post('blocks',form),400);
  const other=await request('invite',{label:'Second'});
  form.set(key,new Blob([blocks.get(key)]));
  assert.equal(await post('blocks',form,other.key),403);
  assert.equal(await post('blocks',form),200);
  assert.equal(await post('complete',{version,id}),409);
  const stale=await request('stage',{version,parts});
  store.db.exec('UPDATE uploads SET created=0 WHERE id=?',stale.id);
  assert.equal(await post('complete',{version,id:stale.id}),403);
  const oversized={...parts,src:Array(6).fill([key,Math.ceil(streamBytes/6)])};
  assert.equal(await post('stage',{version,parts:oversized}),413);
  const ready=await upload(request,version,packed);
  await request('publish',{version,id:ready.id});
  assert.equal(await post('complete',{version,id}),409);
  assert.equal(store.head().id,ready.id);
});
