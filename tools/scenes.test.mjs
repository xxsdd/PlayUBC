import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inspectGLB,validateRoom,move,maxBytes} from '../work/scene-format.mjs';
import {sites} from '../work/pack-schema.mjs';
import {read,reachable,inject} from './scenes.cjs';
import {starter} from './scene-starter.cjs';

const room={id:'library',author:'local',site:sites[0],title:'Library',credits:'Original model',
  bounds:[-3,-3,3,3],spawn:[0,2,Math.PI,0],exit:[0,-2,.5],solids:[[-1,-.5,1,.5]]};

test('validate finite data with a clear entry and a reachable exit',()=>{
  validateRoom(room,sites);
  reachable(room);
  for(const change of [{spawn:[0,0,0,0]},{site:'unknown'},{title:'<script>'},{exit:[0,-2,NaN]},
      {id:'../out'},{solids:[[0,0,1,0]]},{script:'x'}]){
    assert.throws(()=>validateRoom({...room,...change},sites));
  }
  assert.throws(()=>reachable({...room,solids:[[-3,-.5,3,.5]]}),/route/);
  assert.throws(()=>read('../out'),/Invalid scene id/);
  assert.equal(inject('<head>',[{credits:'</script>'}]).match(/<\/script>/g).length,1);
});

test('walking respects furniture, room bounds and exit',()=>{
  const pos=[0,2];
  assert.equal(move(room,pos,0,-4),false);
  assert.ok(pos[1]>=.5);
  move(room,pos,5,0);assert.ok(pos[0]<3);
  move(room,pos,0,-2.5);
  assert.equal(move(room,pos,-5,0),true);
});

test('starter is self-contained, unsupported GLBs fail',async()=>{
  const data=await starter();
  assert.ok(inspectGLB(data).triangles>0);
  assert.throws(()=>inspectGLB(data.subarray(0,-12)));
  assert.throws(()=>inspectGLB(Buffer.alloc(maxBytes+1)));
  const bad=Buffer.from(data);
  const i=bad.indexOf('"name"');
  assert.ok(i>0);
  bad.write('"uri" ',i);
  assert.throws(()=>inspectGLB(bad),/unsafe/);
});

test('Nest pack meets the loader contract',()=>{
  const {stats,room}=read('nest-pizza');
  assert.match(room.sha256,/^[a-f0-9]{64}$/);
  assert.ok(stats.triangles>0);
  assert.equal(room.embedded,undefined);
});
