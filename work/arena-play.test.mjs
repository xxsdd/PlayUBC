import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PerspectiveCamera} from 'three';
import {arenaPlay,aimRay,approach} from './arena-play.js';
import {floorAt,radial,CENTER,RADIUS} from './arena-rules.js';

function client(){
  const player={p:[...approach],yaw:0,pitch:0,jumpHeight:0};
  const camera=new PerspectiveCamera(70,1,.1,300);
  let third=false;
  const noop=()=>{};
  const arena=arenaPlay({
    player,camera,app:{classList:{add:noop,remove:noop},focus:noop},
    held:new Set(),stop:noop,view:()=>third,setView:t=>third=t,invalidate:noop,land:noop
  });
  const receive=fighters=>arena.receive({fighters,id:'local',events:[]},100);
  const ready=()=>receive({local:{x:172,y:floorAt(172,1423),z:1423,yaw:0,hp:100,mp:100,st:100,warp:1,cloneUntil:0}});
  function join(){
    receive({});arena.tick(true);arena.inputs({code:'Enter'});
    assert.equal(arena.take().action,'join');
    assert.equal(arena.active,false);
    ready();arena.follow();
  }
  return {player,camera,arena,receive,join,third:()=>third};
}

test('the arena elevation extract agrees with the campus DEM',()=>{
  const {terrain:t}=JSON.parse(readFileSync(new URL('./world.json',import.meta.url)));
  for(let x=140;x<=220;x+=20)for(let z=1400;z<=1480;z+=20){
    const i=(x-t.x)/t.step+(z-t.z)/t.step*t.nx;
    assert.ok(Math.abs(floorAt(x,z)-t.h[i])<.00001);
  }
});
test('no implicit join, no repeated modal when declining, no walking through the boundary',()=>{
  const {arena,receive,player}=client();
  arena.tick(true);assert.equal(arena.prompt,null);
  receive({});arena.tick(true);assert.equal(arena.prompt,'join');
  arena.escape();player.p=[...CENTER];arena.tick(true);
  assert.equal(arena.prompt,null);assert.ok(radial(...player.p)>RADIUS);
  assert.equal(arena.take(),undefined);
  player.p=[172,1408];arena.tick(true);player.p=[...approach];arena.tick(true);
  assert.equal(arena.prompt,'join');
});
test('third person, single jump passes to campus, X never exits, Esc confirms and restores view',()=>{
  const {arena,join,third,receive,player}=client();
  join();assert.equal(third(),true);
  assert.equal(arena.inputs({code:'Space'}),false);
  assert.ok(arena.inputs({code:'KeyX'}));assert.equal(arena.prompt,null);
  arena.escape();assert.equal(arena.prompt,'leave');
  arena.escape();assert.equal(arena.prompt,null);
  player.p=[172,1416.52];arena.step(0,-.13);
  assert.equal(arena.prompt,'leave');
  arena.inputs({code:'Enter'});assert.equal(arena.take().action,'leave');
  receive({});assert.equal(third(),false);assert.equal(arena.active,false);
  assert.ok(radial(...player.p)>RADIUS);
});
test('holding guard cancels firing, releasing it is urgent, no trusted damage in outgoing packets',()=>{
  const {arena,join}=client();join();
  arena.press('guard',true);arena.press('bolt',true);arena.tick(true);
  assert.equal(arena.urgent,true);assert.deepEqual(arena.take(),{shield:true});
  arena.press('guard',false);assert.ok(arena.urgent);
  arena.press('bolt',true);
  const shot=arena.take();
  assert.equal(shot.action,'bolt');assert.equal(shot.aim.length,3);
  assert.deepEqual(Object.keys(shot).sort(),['action','aim','seq','shield']);
  arena.disconnect();assert.equal(arena.snapshot().available,false);
});
test('no aim snap to an off-axis fighter and no client-side clone casts',()=>{
  const {camera,arena,join}=client();join();
  const origin=[172,81.9,1423];
  const aim=aimRay(camera,origin,[]);
  assert.deepEqual(aimRay(camera,origin,[{x:174,y:80,z:1439,hp:100}]),aim);
  arena.inputs({code:'KeyF'});
  assert.deepEqual(arena.take(),{action:'clone',shield:false,seq:2});
  assert.deepEqual(arena.take(),{shield:false});
  const copy=arena.snapshot();copy.fighters.local.hp=0;
  assert.equal(arena.snapshot().self.hp,100);
});
