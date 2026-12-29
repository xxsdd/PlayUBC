import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
import {catalog,root} from './scenes.cjs';
import {move} from '../work/scene-format.mjs';

// Use the real campus transform, collision grid, and door state machine.
// Stub only the asynchronous renderer so this check can also run in CI.
const work=path.join(root,'work');
const require=createRequire(path.join(work,'package.json'));
const source=require('esbuild').buildSync({
  stdin:{contents:`
    export {canWalk} from './simulation.js';
    export {sceneDoors} from './scene-doors.js';
    export {thresholds} from './room-sites.js';
  `,resolveDir:work},write:false,platform:'node',format:'cjs',bundle:true,
  external:['./scene-registry.js','./scene-room.js']
}).outputFiles[0].text;
const rooms=catalog(false,'fixture');
function build(start){
  const mod={exports:{}};
  const imports={
    './scene-registry.js':{scenes:rooms},
    './scene-room.js':{createRoom:async info=>({
      info,at:info.spawn.slice(0,2),dispose(){},move(x,z){return move(info,this.at,x,z)}
    })}
  };
  new Function('module','require','location',source)(mod,key=>imports[key]??require(key),{search:start});
  return mod.exports;
}
const api=build('');
const player={mode:'walk',p:[0,0]};
const entrances=api.sceneDoors(player,()=>{},()=>{});

test('public indoor catalog has verified assets and no embedded models at startup',()=>{
  const stored=catalog(false,'fixture',true);
  assert.equal(rooms.length,16);
  assert.equal(rooms.some(r=>r.id==='nest-pizza'),false);
  assert.ok(stored.some(r=>r.id==='nest-pizza'));
  const buildings=new Set(stored.map(r=>r.site));
  for(const name of Object.keys(api.thresholds)){
    assert.ok(buildings.has(name),name);
    const r=stored.find(r=>r.site===name);
    assert.match(r.credits,/https:\/\//,r.id);
    assert.notEqual(r.site,r.title,r.id);
  }
  for(const r of rooms){
    assert.match(r.sha256,/^[a-f0-9]{64}$/);
    assert.equal(r.revision,'fixture');
    assert.equal('embedded' in r,false);
  }
});

test('every new mapped threshold permits walk-in, forward motion and a safe return',async()=>{
  for(const {room:r,from,yaw} of entrances.doors){
    if(!Object.hasOwn(api.thresholds,r.site))continue;
    const x=Math.sin(yaw),z=Math.cos(yaw);
    for(let i=-12;i<=5;i++){
      assert.ok(api.canWalk([from[0]+i*.1*x,from[1]+i*.1*z]),r.id+' approach '+i);
    }
    Object.assign(player,{mode:'walk',p:from.slice(),yaw});
    assert.equal(entrances.step(-x,-z),false,r.id);
    for(let j=0;j<5;j++){
      assert.equal(entrances.step(x*.1,z*.1),false,r.id);
      player.p[0]+=x*.1;player.p[1]+=z*.1;
    }
    assert.equal(entrances.step(x*.1,z*.1),true,r.id);
    await Promise.resolve();
    assert.equal(entrances.state().active,r.id);
    const [sx,sz,a]=r.spawn;
    entrances.step(.75*Math.sin(a),.75*Math.cos(a));
    const [u,v]=entrances.state().at;
    assert.ok(Math.hypot(sx-u,sz-v)>.5,r.id);
    assert.ok(entrances.interact());
    assert.deepEqual(player.p,from);
    assert.ok(!entrances.busy&&api.canWalk(player.p),r.id);
  }
});

test('a frame ending on the 52 cm plane cannot miss a rotated entrance',()=>{
  for(const {room:r,from,yaw} of entrances.doors){
    const x=Math.sin(yaw),z=Math.cos(yaw);
    for(const part of [.002,.003,.067,.117,.221]){
      player.p=[from[0]+x*part,from[1]+z*part];
      assert.ok(entrances.step(x*(.52-part),z*(.52-part)),r.id);
      assert.equal(entrances.state().loading,r.id);
      entrances.leave();
    }
  }
});

test('all 16 walking entrances keep the viewing angle and lead back through the open leaves',async()=>{
  for(const {room:r,from,yaw} of entrances.doors){
    const actor={mode:'walk',p:from.slice(),yaw:yaw-.1,pitch:.06};
    const doors=api.sceneDoors(actor,()=>{},()=>{});
    doors.prepare(true);await Promise.resolve();
    const model=doors.preview.model;
    assert.equal(doors.step(.53*Math.sin(yaw),.53*Math.cos(yaw)),true,r.id);
    const h=r.spawn[2],s=Math.sin(h),c=Math.cos(h);
    assert.equal(doors.room,model);
    assert.ok(Math.abs(actor.yaw-h+.1)<1e-6,r.id);
    assert.equal(actor.pitch,.06);
    doors.step(.42*s,.42*c);
    actor.yaw+=Math.PI;
    doors.step(-.6*s,-.6*c);
    assert.equal(doors.busy,false,r.id);
    assert.ok(Math.abs(actor.yaw-yaw+.1-Math.PI)<1e-6,r.id);
    assert.equal(doors.preview.model,model);
    assert.ok(api.canWalk(actor.p),r.id);
  }
});

test('a low flight hitting a side light or the transom cannot enter the room',()=>{
  const d=entrances.doors.find(d=>d.room.id==='rec-north');
  const {from,yaw}=d,s=Math.sin(yaw),c=Math.cos(yaw);
  const actor={mode:'walk',p:from.slice(),yaw,pitch:0},drone={active:true,height:4.6};
  const doors=api.sceneDoors(actor,()=>{},()=>{},drone);
  assert.equal(doors.step(.66*s,.66*c),true);
  assert.equal(doors.busy,false);
  actor.p=[from[0]+2*c,from[1]-2*s];drone.height=1.65;
  assert.equal(doors.step(.66*s,.66*c),true);
  assert.equal(doors.busy,false);
});

test('rapid cancellation cannot replace the next loaded room',async()=>{
  const [a,b]=entrances.doors;
  const actor={mode:'walk',p:a.from.slice()};
  const doors=api.sceneDoors(actor,()=>{},()=>{});
  assert.ok(doors.interact());
  assert.ok(doors.leave());
  actor.p=b.from.slice();
  assert.ok(doors.interact());
  await Promise.resolve();
  assert.equal(doors.state().active,b.room.id);
  assert.ok(doors.leave());
});

test('a hidden room link cannot load a shelved model',()=>{
  for(const key of ['scene','door']){
    const actor={mode:'walk',p:[1,2]};
    const doors=build('?'+key+'=nest-pizza').sceneDoors(actor,()=>{},()=>{});
    assert.deepEqual(actor.p,[1,2]);
    assert.equal(doors.busy,false);
  }
});

test('a low crossing reuses the live preview, preserving the off-centre camera in both directions',async()=>{
  for(const {room:r,from,yaw} of entrances.doors){
    const actor={mode:'walk',p:from.slice(),yaw:yaw+.18,pitch:.12};
    const drone={active:true,height:1.91,settle(){}};
    const doors=api.sceneDoors(actor,()=>{},()=>{},drone);
    const s=Math.sin(yaw),c=Math.cos(yaw);
    actor.p[0]+=.6*c;actor.p[1]-=.6*s;
    doors.prepare();await Promise.resolve();
    const before=doors.preview.model;
    assert.equal(doors.step(.56*s,.56*c),true,r.id);
    assert.equal(doors.room,before);
    const h=r.spawn[2];
    assert.ok(Math.abs(actor.yaw-h-.18)<1e-6,r.id);
    const back=()=>doors.reverse(-.08*Math.sin(h),-.08*Math.cos(h));
    drone.height=4;assert.equal(back(),false);
    drone.height=1.91;assert.equal(back(),true);
    assert.equal(doors.busy,false);
    assert.ok(Math.abs((actor.p[0]-from[0])*c-(actor.p[1]-from[1])*s-.6)<1e-6,r.id);
    assert.ok(Math.abs(actor.yaw-yaw-.18)<1e-6,r.id);
    assert.equal(actor.pitch,.12);
    assert.equal(doors.preview.model,before);
    drone.active=false;doors.prepare();
    assert.equal(doors.preview,null);
  }
});
