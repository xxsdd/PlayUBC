import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes} from 'node:crypto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import service,{Releases} from './worker.mjs';
import {combine} from './bundle.mjs';
import {previewBytes,partBytes} from './limits.mjs';

test('invites, previews, conflicts, restore, revocation, owner separation',async()=>{
  const db=new DatabaseSync(':memory:');
  const key=randomBytes(32).toString('hex');
  const env={OWNER_HASH:createHash('sha256').update(key).digest('hex'),WRITE_LIMIT:{limit:async()=>({success:true})}};
  const store=new Releases({storage:{sql:{exec:(sql,...args)=>db.prepare(sql).all(...args)}}},env);
  env.STORE={get:()=>store,idFromName:id=>id};
  const origin='https://studio.example';
  async function send(path,token,body,site=origin){
    const headers={Origin:site};
    if(token)headers.Authorization='Bearer '+token;
    const req=new Request(origin+path,{method:body?'POST':'GET',body:body instanceof FormData?body:JSON.stringify(body),headers});
    if(body)req.headers.set('Content-Length',(await req.clone().arrayBuffer()).byteLength);
    return service.fetch(req,env);
  }
  assert.equal((await send('/api/state')).status,401);
  assert.equal((await send('/api/invite',key,{label:'test'},'https://example.org')).status,403);
  const invite=await (await send('/api/invite',key,{label:'test'})).json();
  const guest=invite.key;
  assert.equal((await send('/api/invite',guest,{label:'bad'})).status,403);
  const sized=(sizes)=>{
    const data=new FormData();data.set('version','0');
    for(const [i,key] of ['src','desktop','mobile'].entries()){
      const dataBytes=new Uint8Array(sizes[i]);dataBytes.set([31,139]);
      data.set(key,new Blob([dataBytes]));
    }
    return send('/api/preview',guest,data);
  };
  const big=await sized([partBytes,540000,500000]);
  assert.equal(big.status,200);
  const bigId=(await big.json()).id;
  assert.equal((await (await send('/api/source/'+bigId,guest)).arrayBuffer()).byteLength,partBytes);
  assert.equal((await sized([partBytes+1,500000,500000])).status,413);
  assert.equal((await sized([partBytes,550000,previewBytes-partBytes-550000])).status,413);
  assert.equal(store.rows('SELECT COUNT(*) AS n FROM builds')[0].n,1);
  assert.equal((await send('/api/restore',guest,{revision:0,version:0})).status,403);
  const form=new FormData();form.set('version','0');
  for(const k of ['desktop','mobile','src'])form.set(k,new Blob([new Uint8Array([31,139,...new Array(60).fill(0)])]));
  const {id}=await (await send('/api/preview',guest,form)).json();
  assert.ok(id);
  assert.equal((await (await send('/build/live')).json()).id,null);
  assert.equal((await send('/build/'+id+'/desktop')).status,200);
  assert.equal((await send('/build/'+id+'/desktop')).headers.get('cache-control'),'no-store');
  assert.equal((await send('/api/source/'+id)).status,401);
  const publish=()=>send('/api/publish',guest,{version:0,id});
  const responses=await Promise.all([publish(),publish()]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
  assert.equal((await (await send('/build/live')).json()).id,id);
  assert.equal((await send('/build/live')).headers.get('cache-control'),'no-store');
  for(const target of ['desktop','mobile'])
    assert.equal((await send('/build/'+id+'/'+target)).headers.get('cache-control'),'private, max-age=86400, immutable');
  assert.equal((await send('/api/revoke',key,{id:invite.id})).status,200);
  assert.equal((await send('/api/state',guest)).status,403);
  assert.equal((await send('/api/restore',key,{version:1,revision:0})).status,200);
  assert.equal((await send('/build/'+id+'/mobile')).headers.get('cache-control'),'no-store');
  const state=await (await send('/api/state',key)).json();
  assert.equal(state.head.id,null);assert.equal(state.history.length,2);
});
test('GitHub overlays preserve Studio changes and stop on conflicts',()=>{
 const old={a:'one',b:'two'}, git={...old,b:'new'}, local={...old,a:'other'};
 assert.deepEqual(combine(old,git,local),{a:'other',b:'new'});
 assert.throws(()=>combine(old,git,{...local,b:'different'}),/both changed/);
 assert.deepEqual(combine({a:'old',b:'old'},{a:'new',b:'old',c:'local'}, {c:'local'}),
   {a:'new',b:'old',c:'local'});
});
