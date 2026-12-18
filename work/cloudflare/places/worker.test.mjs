import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import worker,{Place} from './worker.mjs';

const origin='https://playubc.com';
const edit={version:0,category:'Transit',description:'Meet by the bus loop.',facilities:['Seating'],accessibility:['Ramp']};
function site(){
  const objects=new Map();
  function get(id){
    if(!objects.has(id)){
      const db=new DatabaseSync(':memory:');
      objects.set(id,new Place({storage:{sql:{exec:(sql,...args)=>db.prepare(sql).all(...args)}}}));
    }
    return objects.get(id);
  }
  const allowed={limit:async()=>({success:true})};
  const env={SITE_ORIGIN:origin,READ_ONLY:'false',GUIDES:{idFromName:id=>id,get},EDIT_LIMIT:allowed,TOTAL_LIMIT:allowed};
  return (v,query='?id=exchange',headers={},override={})=>{
    const body=JSON.stringify(v);
    return worker.fetch(new Request(origin+'/api/places'+query,body?{method:'POST',body,headers:{
      Origin:origin,'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(body)),...headers}}:{}),{...env,...override});
  };
}
test('public catalog, independent landmarks, race, cooldown and history',async t=>{
  t.mock.timers.enable({apis:['Date'],now:10000});
  const send=site();
  assert.equal((await (await send(undefined,'')).json()).places.exchange,'UBC Exchange');
  assert.equal((await send(undefined,'?id=__proto__')).status,404);
  const race=await Promise.all([send(edit),send({...edit,description:'Bus stop'})]);
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  assert.equal((await send({version:1,restore:0})).status,429);
  assert.equal((await (await send(undefined,'?id=nest')).json()).current.version,0);
  for(let version=1;version<18;version++){
    t.mock.timers.tick(4000);
    assert.equal((await send({...edit,version,description:'Test '+version})).status,200);
  }
  const head=await (await send()).json();
  assert.equal(head.history.length,15);
  assert.deepEqual((await (await send(undefined,'?id=exchange&before='+head.next)).json()).history.map(r=>r.version),[3,2,1]);
  t.mock.timers.tick(4000);
  const restored=await (await send({version:18,restore:2})).json();
  assert.equal(restored.current.description,'Test 1');
  assert.equal(restored.history[1].version,18);
  t.mock.timers.tick(4000);
  const reset=await (await send({version:19,restore:0})).json();
  assert.equal(reset.current.version,20);
  assert.equal(reset.current.description,'');
  assert.equal(reset.current.restoredFrom,0);
});
test('only same-origin, bounded and allowlisted edits',async()=>{
  const send=site();
  for(const bad of [{name:'Other'},{category:'x'},{description:'<b>x</b>'},{description:'x'.repeat(401)},
    {description:'example.com'},{facilities:['Seating','Seating']},{accessibility:['Other']},{restore:0},{version:-1}])
    assert.equal((await send({...edit,...bad})).status,400);
  assert.equal((await send(edit,undefined,{Origin:'https://example.org'})).status,403);
  assert.equal((await send(edit,undefined,{'Content-Type':'text/plain'})).status,415);
  assert.equal((await send({...edit,description:'a'.repeat(4500)})).status,413);
  assert.equal((await send(edit,undefined,{},{READ_ONLY:'true'})).status,403);
  assert.equal((await send(edit,undefined,{},{EDIT_LIMIT:{limit:async()=>({success:false})}})).status,429);
  assert.equal((await send({version:0,restore:999})).status,404);
});
