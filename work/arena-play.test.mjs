import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';
import {PerspectiveCamera,Vector3} from 'three';
import {arenaPlay,aimRay,approach} from './arena-play.js';
import {AMMO,RELOAD,edgeDistance,edgePoint,floorAt,CENTER,trace,RANGE} from './arena-rules.js';
import {Arena} from './cloudflare/arena.mjs';

const [cx,cz]=CENTER;
const spawn={x:cx,y:floorAt(cx,cz-24),z:cz-24,yaw:0,hp:100,mp:100,st:100,
  warp:1,cloneUntil:0,ammo:AMMO,reloadUntil:0};

function client(busy=false,stick){
  const player={p:[...approach],yaw:0,pitch:0,jumpHeight:0};
  const camera=new PerspectiveCamera(70,1,.1,300);
  let third=false;
  const noop=()=>{},cues=[];
  const arena=arenaPlay({
    player,camera,app:{classList:{add:noop,remove:noop},focus:noop,hasAttribute:k=>busy&&k==='aria-busy'},
    walker:{group:{visible:true,position:new Vector3()},step:noop},sound:{combat:e=>cues.push(e.kind)},
    held:new Set(),stick,stop:noop,view:()=>third,setView:t=>third=t,invalidate:noop,land:()=>{player.jumpHeight=0}
  });
  const receive=(fighters,time=100)=>arena.receive({fighters,id:'local',events:[]},time);
  const ready=(state={},time)=>receive({local:{...spawn,...state}},time);
  function join(){
    receive({});arena.tick(true);arena.inputs({code:'Enter'});
    assert.equal(arena.take().action,'join');
    assert.equal(arena.active,false);
    ready();arena.follow();
  }
  return {player,camera,arena,receive,ready,join,cues,third:()=>third};
}

test('stadium warmup is covered, bounded and never spawns or moves the player',()=>{
  const {arena,camera,player,cues}=client(true);
  arena.tick(false);
  const start=player.p.slice();
  for(let i=0;i<4;i++){
    arena.prime();
    assert.equal(Math.sign(camera.position.z-cz),i%2?-1:1);
  }
  camera.position.set(1,2,3);arena.prime();
  assert.deepEqual(camera.position.toArray(),[1,2,3]);
  assert.deepEqual(player.p,start);assert.deepEqual(cues,[]);
  assert.equal(arena.active,false);assert.equal(arena.take(),undefined);
  const visible=client();
  visible.arena.tick(false);visible.arena.prime();
  assert.equal(visible.camera.position.length(),0);
});

test('touch dodge uses stick direction relative to the camera even at partial travel',()=>{
  const {arena,join,player}=client(false,{amount:.55,left:-.55,forward:0});
  join();player.yaw=Math.PI/2;
  arena.inputs({code:'ShiftLeft'});
  const {action,move}=arena.take();
  assert.equal(action,'dodge');
  assert.ok(Math.abs(move[0])<.001&&Math.abs(move[1]-1)<.001);
});

test('room deadline drives the clock and a new round releases controls and resets the view',()=>{
  const {arena,join,player}=client();join();
  const update=(time,roundEnd)=>arena.receive({id:'local',fighters:{local:spawn},events:[],roundEnd},time);
  update(100,700);assert.equal(arena.timer,'10:00');
  update(633.1,700);assert.equal(arena.timer,'01:07');
  arena.press('guard',true);player.p=[cx+8,cz];
  update(700,1300);assert.equal(arena.timer,'10:00');
  assert.equal(arena.guarding,false);assert.deepEqual(player.p,[spawn.x,spawn.z]);
  arena.disconnect();assert.equal(arena.timer,'');
});

test('F swaps a live echo even with zero MP and reverts to a summon after expiry',()=>{
  const {arena,join,ready}=client();join();
  const echo={mp:0,echo:[cx,cz,0,100,115],cloneUntil:115,swapReady:101};
  ready(echo,100.1);arena.inputs({code:'KeyF'});assert.equal(arena.take().action,undefined);
  ready(echo,101.1);
  arena.snapshot().self.echo[0]=-10;
  assert.equal(arena.snapshot().fighters.local.echo[0],cx);
  arena.press('guard',true);arena.inputs({code:'KeyF'});
  assert.deepEqual(arena.take(),{action:'swap',shield:false,seq:2});
  ready({hp:0},114);ready({},117);
  arena.inputs({code:'KeyF'});assert.equal(arena.take().action,'clone');
});

test('F consumes a single swap, lands the player, then observes the room deadline even after a missed summon',t=>{
  let now=1000;
  t.mock.method(performance,'now',()=>now);
  const {arena,join,ready,player}=client();join();
  const fresh={warp:2,x:cx+3,cloneReady:115};
  ready({echo:[cx,cz,0,100,115],cloneUntil:115,swapReady:101,cloneReady:115},102);
  player.jumpHeight=.55;player.yaw=1.4;
  arena.inputs({code:'KeyF'});
  assert.equal(arena.take().action,'swap');
  ready(fresh,102.1);
  assert.deepEqual([player.p[0],player.jumpHeight,player.yaw],[cx+3,0,1.4]);
  now+=3000;
  arena.inputs({code:'KeyF'});assert.equal(arena.take().action,undefined);
  arena.disconnect();ready(fresh,114.9);
  arena.inputs({code:'KeyF'});assert.equal(arena.take().action,undefined);
  now+=110;
  arena.inputs({code:'KeyF'});assert.equal(arena.take().action,'clone');
});

test('the stadium, approach and exterior landings clear actual campus buildings and use the same ground',()=>{
  const bundle=buildSync({
    stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:"export {canWalk,footHeight} from './simulation.js'"},
    platform:'node',format:'cjs',bundle:true,write:false,loader:{'.bin':'binary','.jpg':'binary','.png':'binary'}
  });
  const mod={exports:{}};
  new Function('module',bundle.outputFiles[0].text)(mod);
  const {canWalk,footHeight}=mod.exports;
  function check(p){
    assert.ok(canWalk(p),'campus obstacle at '+p);
    assert.ok(Math.abs(floorAt(...p)-footHeight(...p))<.00001,'terrain mismatch at '+p);
  }
  check(approach);
  for(let i=0;i<720;i++)for(const d of [-.5,.35,2])check(edgePoint(i*Math.PI/360,d));
  for(let x=cx-88;x<=cx+88;x+=2)for(let z=cz-88;z<=cz+88;z+=2)
    if(edgeDistance(x,z)<=0)check([x,z]);
});
test('no implicit join, no repeated modal when declining, no walking through the boundary',()=>{
  const {arena,receive,player}=client();
  arena.tick(true);assert.equal(arena.prompt,null);
  receive({});arena.tick(true);assert.equal(arena.prompt,'join');
  arena.escape();player.p=[...CENTER];arena.tick(true);
  assert.equal(arena.prompt,null);assert.ok(edgeDistance(...player.p)>0);
  assert.equal(arena.take(),undefined);
  player.p=edgePoint(Math.PI,7);arena.tick(true);player.p=[...approach];arena.tick(true);
  assert.equal(arena.prompt,'join');
});
test('third person, single jump passes to campus, X never exits, Esc confirms and restores view',()=>{
  const {arena,join,third,receive,player}=client();
  join();assert.equal(third(),true);
  assert.equal(arena.inputs({code:'Space'}),false);
  assert.ok(arena.inputs({code:'KeyX'}));assert.equal(arena.prompt,null);
  arena.escape();assert.equal(arena.prompt,'leave');
  arena.escape();assert.equal(arena.prompt,null);
  player.p=edgePoint(Math.PI,-.52);arena.step(0,-.13);
  assert.equal(arena.prompt,'leave');
  arena.inputs({code:'Enter'});assert.equal(arena.take().action,'leave');
  receive({});assert.equal(third(),false);assert.equal(arena.active,false);
  assert.ok(Math.abs(edgeDistance(...player.p)-2)<.001);
});
test('holding fire waits for the room to refill the magazine, with one reload cue',()=>{
  const {arena,join,ready,cues}=client();join();
  ready({ammo:0,reloadUntil:100+RELOAD});
  arena.press('bolt',true);arena.tick(true);
  assert.equal(arena.urgent,false);
  assert.deepEqual(arena.take(),{shield:false});
  ready({ammo:0,reloadUntil:100+RELOAD},100.5);
  assert.deepEqual(cues,['reload']);
  arena.tick(true);
  assert.equal(arena.take().action,undefined);
  ready({ammo:0,reloadUntil:100+RELOAD},102);
  arena.tick(true);
  assert.equal(arena.take().action,undefined);
  ready({ammo:AMMO,reloadUntil:0},102.1);
  arena.tick(true);
  assert.equal(arena.take().action,'bolt');
  assert.equal(arena.snapshot().self.ammo,AMMO);
  assert.deepEqual(cues,['reload']);
});
test('a buffered F after the eighth bolt respects the room lockout from transmission',t=>{
  let now=1000;
  t.mock.method(performance,'now',()=>now);
  const {arena,join,ready}=client();join();
  ready({ammo:1});
  arena.press('bolt',true);
  now+=75; // A recent movement packet delayed the shot.
  assert.equal(arena.take().action,'bolt');
  now+=18;
  ready({ammo:0,reloadUntil:100+RELOAD});
  arena.inputs({code:'KeyF'});
  now+=75;
  arena.tick(true);
  assert.equal(arena.take().action,undefined);
  now+=65;
  arena.tick(true);
  assert.equal(arena.take().action,'clone');
  arena.tick(true);
  assert.equal(arena.take().action,undefined);
});
test('empty magazine blocks only primary shots, not shield, skills or retreat',()=>{
  for(const [code,action] of [['KeyQ','flame'],['KeyF','clone'],['KeyR','burst'],['ShiftLeft','dodge']]){
    const {arena,join,ready}=client();join();
    ready({ammo:0,reloadUntil:100+RELOAD});
    arena.press('guard',true);
    assert.deepEqual(arena.take(),{shield:true});
    arena.press('guard',false);
    arena.press('bolt',true);
    assert.equal(arena.inputs({code}),true);
    assert.equal(arena.take().action,action);
    arena.escape();
    assert.equal(arena.prompt,'leave');
  }
});
test('a knockout drops held input and respawn accepts the server warp and resources',()=>{
  const {arena,join,ready,player,cues}=client();join();
  arena.press('bolt',true);
  ready({hp:0,ammo:0,respawn:103});
  arena.tick(true);
  assert.equal(arena.inputs({code:'Space'}),true);
  assert.deepEqual(arena.take(),{shield:false});
  const [x,z]=edgePoint(.39,-18);
  ready({x,z,warp:2,protect:106},103);
  arena.tick(true);
  assert.deepEqual(cues,['respawn']);
  assert.deepEqual(player.p,[x,z]);
  assert.deepEqual(arena.take(),{shield:false});
  assert.equal(arena.snapshot().self.ammo,AMMO);
  arena.press('bolt',true);
  assert.equal(arena.take().action,'bolt');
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
  const origin=[spawn.x,spawn.y+1.35,spawn.z];
  const aim=aimRay(camera,origin,[]);
  assert.deepEqual(aimRay(camera,origin,[{x:cx+2,y:floorAt(cx+2,cz),z:cz,hp:100}]),aim);
  arena.inputs({code:'KeyF'});
  assert.deepEqual(arena.take(),{action:'clone',shield:false,seq:2});
  assert.deepEqual(arena.take(),{shield:false});
  const copy=arena.snapshot();copy.fighters.local.hp=0;
  assert.equal(arena.snapshot().self.hp,100);
});
test('Q steers through the crosshair in existing poses only, without a second cast',()=>{
  const {arena,player,camera,join,ready}=client();join();
  arena.inputs({code:'KeyQ'});
  const shot=arena.take();
  assert.equal(shot.action,'flame');
  ready({jet:[shot.seq,...shot.aim]});
  arena.snapshot().self.jet[0]=999;
  assert.equal(arena.snapshot().fighters.local.jet[0],shot.seq);
  player.yaw=Math.PI/2;player.pitch=.2;arena.follow();
  assert.equal(arena.urgent,false);
  const steering=arena.take();
  assert.deepEqual(Object.keys(steering).sort(),['aim','shield']);
  const eye=camera.getWorldDirection(new Vector3()).multiplyScalar(15+Math.hypot(camera.position.x-spawn.x,camera.position.z-spawn.z)).add(camera.position);
  const source=new Vector3(spawn.x,spawn.y+1.35,spawn.z);
  assert.ok(steering.aim[0]>.94&&eye.sub(source).normalize().distanceTo(new Vector3(...steering.aim))<1e-6);
  arena.press('guard',true);
  assert.deepEqual(arena.take(),{shield:true});
  ready({});arena.press('guard',false);
  assert.deepEqual(arena.take(),{shield:false});
});
test('only a local lotus opens the shoulder view and its camera eases back to the same aim',()=>{
  const {arena,camera,join}=client();join();
  const start=camera.position.clone();
  const flower=(time,echo)=>arena.receive({id:'local',fighters:{local:spawn},
    events:[{owner:'local',kind:'burst',time,echo}]},time+.36);
  flower(100,1);arena.follow();assert.ok(camera.position.distanceTo(start)<1e-5);
  flower(101,0);arena.follow();assert.ok(camera.position.distanceTo(start)>1);
  arena.receive({id:'local',fighters:{local:spawn},events:[]},102.2);
  arena.follow();assert.ok(camera.position.distanceTo(start)<1e-5);
});

test('near wall contact stays centred on a shoulder-camera sweep',()=>{
  const {arena,player,camera,join}=client();join();
  camera.aspect=16/9;camera.updateProjectionMatrix();
  player.pitch=0;player.yaw=0;player.p=[cx+10,cz+3];
  arena.follow();arena.inputs({code:'KeyQ'});
  const {aim}=arena.take();
  const origin=[player.p[0],floorAt(...player.p)+1.35,player.p[1]];
  const d=trace(origin,aim,RANGE.flame);
  assert.ok(d>5&&d<8);
  const screen=new Vector3(...origin).addScaledVector(new Vector3(...aim),d).project(camera);
  assert.ok(Math.hypot(screen.x,screen.y)<.001);
});
test('a bolt has one local recoil while support skills keep the firing hand free',t=>{
  let now=1000;
  t.mock.method(performance,'now',()=>now);
  const {arena,join,camera}=client();join();
  const eye=camera.position.clone(),sight=camera.getWorldDirection(new Vector3());
  arena.press('bolt',true);arena.take();arena.press('bolt',false);
  assert.equal(arena.pose().cast,1);
  now+=53;arena.follow();
  assert.ok(eye.distanceTo(camera.position)>.01);
  assert.ok(sight.distanceTo(camera.getWorldDirection(new Vector3()))<1e-6);
  now+=250;arena.follow();
  assert.ok(eye.distanceTo(camera.position)<.00001);
  arena.inputs({code:'KeyF'});arena.take();assert.equal(arena.pose().cast,0);
});
test('the unadjusted third-person camera can fire along either opening sightline',()=>{
  for(const order of [['local','rival'],['rival','local']]){
    const {arena,receive}=client(),room=new Arena();
    const [x,z]=approach,gate={x,z,y:floorAt(x,z),yaw:0,mode:'walk'};
    receive({},0);arena.tick(true);arena.inputs({code:'Enter'});
    const poses={};
    for(const id of order){
      const request=id==='local'?arena.take():{action:'join',seq:1};
      poses[id]=room.update(id,gate,request,0).pose;
    }
    const {fighters}=room.update('local',poses.local,{},4).arena;
    receive(fighters,4);
    arena.follow();
    arena.press('bolt',true);
    const packet=arena.take();
    assert.equal(packet.action,'bolt');
    const shot=room.update('local',poses.local,packet,4.1).arena;
    assert.equal(shot.fighters.rival.hp,84);
    assert.equal(shot.fighters.local.ammo,AMMO-1);
  }
});
