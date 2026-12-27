import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Arena} from './arena.mjs';
import {CENTER,WALLS,floorAt,radial,walkArena,echoOrigins,ECHO_TIME,ECHO_SPEED,ROUND_TIME,
  WATCH,AMMO,RELOAD,RESPAWN,DEM,edgePoint,edgeDistance,outsidePoint} from '../arena-rules.js';

const [cx,cz]=CENTER;
function at(x,z,yaw=0){return {x,y:floorAt(x,z),z,yaw,mode:'walk'}}
const gate=at(...edgePoint(Math.PI,2));
const join={action:'join',seq:1};
const shoot=(seq,aim=[0,0,1])=>({seq,action:'bolt',aim});
function match(){
  const room=new Arena();
  const a=room.update('a',gate,join,0).pose;
  const b=room.update('b',gate,join,0).pose;
  function play(id,packet,t,pose=id==='a'?a:b){
    return room.update(id,pose,packet,t).arena;
  }
  return {room,a,b,play};
}
function place(room,id,x,z,yaw=0){
  const p=at(x,z,yaw);
  assert.ok(walkArena(x,z));
  Object.assign(room.roster.get(id),p);
  return p;
}

test('stadium DEM matches every source sample and interpolates along the same diagonal',()=>{
  const {terrain}=JSON.parse(readFileSync(new URL('../world.json',import.meta.url),'utf8'));
  assert.equal(DEM.step,terrain.step);
  assert.equal(DEM.h.length,DEM.nx*DEM.nz);
  for(let j=0;j<DEM.nz;j++)for(let i=0;i<DEM.nx;i++){
    const x=DEM.x+i*DEM.step,z=DEM.z+j*DEM.step;
    const base=(z-terrain.z)/terrain.step*terrain.nx+(x-terrain.x)/terrain.step;
    assert.equal(DEM.h[j*DEM.nx+i],terrain.h[base]);
    assert.equal(floorAt(x,z),terrain.h[base]);
    if(i===DEM.nx-1||j===DEM.nz-1)continue;
    const middle=(terrain.h[base+1]+terrain.h[base+terrain.nx])/2;
    assert.ok(Math.abs(floorAt(x+5,z+5)-(terrain.h[base]+middle)/2)<1e-8);
    assert.ok(Math.abs(floorAt(x+15,z+15)-(terrain.h[base+terrain.nx+1]+middle)/2)<1e-8);
  }
});

test('rotated stadium ellipse shares its boundary with the gate, shots and exterior landings',()=>{
  assert.deepEqual(CENTER,[165,1445]);
  assert.ok(Math.abs(radial(...edgePoint(.39))-88)<1e-8);
  assert.ok(Math.abs(radial(...edgePoint(.39+Math.PI/2))-62)<1e-8);
  assert.ok(walkArena(...CENTER));
  const {room,play}=match();
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24;
    const p=edgePoint(a,-3);
    assert.ok(walkArena(...p));
    assert.ok(!walkArena(...edgePoint(a,.1)));
    assert.ok(Math.abs(edgeDistance(...p)+3)<1e-8);
    assert.ok(Math.abs(edgeDistance(...outsidePoint(...p))-2)<1e-8);
    const pose=place(room,'a',...p);
    const hit=play('a',shoot(i+2,[Math.sin(a),0,Math.cos(a)]),4+i*2,pose);
    const [x,,z]=hit.events[0].to;
    assert.ok(Math.abs(edgeDistance(x,z))<.001);
  }
  const entry=room.update('guest',at(...edgePoint(1,2)),join,110);
  assert.ok(entry.arena.fighters.guest);
  assert.equal(room.update('fan',at(cx+WATCH,cz),null,111).arena.id,'fan');
  assert.equal(room.update('fan',at(cx+WATCH+.1,cz),null,112).arena,undefined);
});

test('two open spawns, manual long shot, safe wider reinforcements and flanking cover',()=>{
  const {a,b,room,play}=match();
  assert.deepEqual([a.x,a.z,a.yaw,b.x,b.z,b.yaw],[165,1421,0,165,1469,Math.PI]);
  assert.equal(play('a',shoot(2),4).fighters.b.hp,84);
  assert.ok(WALLS.length>=12&&WALLS.length<=16);
  for(const {x,z,w,d} of WALLS){
    assert.ok(!walkArena(x,z));
    for(const u of [-w/2,w/2])for(const v of [-d/2,d/2])assert.ok(edgeDistance(x+u,z+v)<-3);
  }
  for(let i=0;i<14;i++){
    const {x,z}=room.update('guest'+i,gate,join,4.2).pose;
    assert.ok(walkArena(x,z,2));
    assert.ok(radial(x,z)>32);
  }
});

test('arena needs an explicit join from the edge and excludes bystanders and vehicles',()=>{
  const room=new Arena();
  assert.equal(room.update('guest',at(0,0),join,0).arena,undefined);
  const result=room.update('guest',at(cx,cz),join,0);
  assert.ok(edgeDistance(result.pose.x,result.pose.z)>0);
  assert.deepEqual(result.arena.fighters,{});
  assert.deepEqual(room.update('car',{...gate,mode:'ferrari'},join,0).arena.fighters,{});
  const {pose}=room.update('fighter',gate,join,0);
  assert.ok(walkArena(pose.x,pose.z));
  const replay=room.update('guest',gate,join,.3);
  assert.deepEqual(Object.keys(replay.arena.fighters),['fighter']);
  const s=room.update('guest',gate,shoot(2),4).arena;
  assert.equal(s.events.length,0);
  assert.equal(s.fighters.fighter.hp,100);
  const out=room.update('fighter',pose,{action:'leave',seq:2},4);
  assert.ok(edgeDistance(out.pose.x,out.pose.z)>0);
  assert.deepEqual(out.arena.fighters,{});
  assert.deepEqual(room.update('fighter',gate,join,5).arena.fighters,{});
});

test('manual bolt hits once, never retargets, ignores forged stats and clips the perimeter',()=>{
  const {play}=match();
  const early=play('a',shoot(2),1);
  assert.equal(early.fighters.a.protect,0);
  assert.equal(early.fighters.b.hp,100);
  const miss=play('a',{...shoot(3,[Math.cos(.2),Math.sin(.2),0]),target:'b',damage:999,hp:999},3.1);
  assert.equal(miss.fighters.b.hp,100);
  assert.equal(miss.fighters.a.hp,100);
  assert.equal(miss.events.length,1);
  const [x,,z]=miss.events[0].to;
  assert.ok(Math.abs(edgeDistance(x,z))<.001);
  const hit=play('a',shoot(4),3.4);
  assert.deepEqual(hit.events.map(e=>e.kind),['bolt','hit']);
  assert.equal(hit.events[1].target,'b');
  assert.equal(hit.fighters.b.hp,84);
  assert.equal(play('b',{},3.41).events.length,3);
  assert.deepEqual(play('b',{},3.42).events,[]);
  for(const [action,t] of [[shoot(5),3.45],[shoot(5),4],[shoot(6,[0,0,2]),4.2],
    [shoot(7,[NaN,0,1]),4.3],[{action:'constructor',seq:8},4.4]]){
    assert.equal(play('a',action,t).fighters.b.hp,84);
  }
});

test('directional shield catches frontal shots, lets rear shots through and exhausts stamina',()=>{
  const {play,b}=match();
  play('b',{shield:true},4);
  const guarded=play('a',shoot(2),4.2);
  assert.equal(guarded.events[1].kind,'block');
  assert.equal(guarded.fighters.b.hp,100);
  assert.ok(guarded.fighters.b.st<100);
  play('b',{shield:true},4.3,{...b,yaw:0});
  const rear=play('a',shoot(3),4.5);
  assert.equal(rear.fighters.b.hp,84);
  const tired=play('b',{shield:true},16);
  assert.equal(tired.fighters.b.st,0);
  assert.equal(tired.fighters.b.shield,false);
  assert.equal(play('b',{},17.5).fighters.b.st,24);
});

test('held fire survives packet jitter without granting sustained rapid fire',()=>{
  const {play}=match();
  let shots=0;
  const fire=(seq,t)=>play('a',shoot(seq,[1,0,0]),t).events.filter(e=>e.kind==='bolt').length;
  for(let i=0;i<16;i++)shots+=fire(i+2,4+Math.ceil(i*.262/.095)*.095+(i>=8?RELOAD:0));
  assert.equal(shots,16);
  let spam=0;
  for(let i=0;i<100;i++)spam+=fire(i+20,10+i*.08);
  assert.ok(spam<=33);
});

test('a magazine counts actual manual casts, recharges after 1.6s and allows other skills',()=>{
  const {play,room}=match();
  assert.deepEqual([AMMO,RELOAD],[8,1.6]);
  const aim=[1,0,0];
  const summoned=play('a',summon,4);
  assert.equal(summoned.fighters.a.ammo,AMMO);
  for(let n=0;n<AMMO;n++){
    const volley=play('a',shoot(3+n,aim),4.25+n*.25);
    assert.equal(volley.events.filter(e=>e.kind==='bolt').length,2);
    assert.equal(volley.fighters.a.ammo,AMMO-1-n);
    assert.equal(volley.fighters.a.reloadUntil,n<7?0:6+RELOAD);
  }
  const forged=play('a',{...shoot(11,aim),ammo:8,reloadUntil:0},6.3);
  assert.equal(forged.fighters.a.ammo,0);
  assert.equal(forged.events.length,0);
  assert.equal(play('a',{action:'flame',seq:12,aim},6.5).events[0].kind,'flame');
  assert.equal(play('a',shoot(13,aim),7.599).events.length,0);
  const full=room.update('watcher',gate,null,6+RELOAD).arena.fighters.a;
  assert.deepEqual([full.ammo,full.reloadUntil],[8,0]);
  const resumed=play('a',shoot(14,aim),7.6);
  assert.equal(resumed.fighters.a.ammo,7);
  assert.equal(play('a',shoot(14,aim),7.9).fighters.a.ammo,7);
  assert.equal(play('a',shoot(15,[0,0,0]),8).fighters.a.ammo,7);
  play('a',{action:'leave',seq:16},8.3);
  assert.equal(play('a',{action:'join',seq:17},8.6,gate).fighters.a.ammo,8);
});

test('dodge only consumes stamina for a valid move and briefly evades return fire',()=>{
  const {room,play,b}=match();
  const bad=play('a',{action:'dodge',seq:2,move:[7,0]},4);
  assert.equal(bad.fighters.a.st,100);
  const dash=play('a',{action:'dodge',seq:3,move:[0,1]},4.2);
  assert.equal(dash.fighters.a.st,75);
  const {x,y,z}=dash.fighters.a;
  const aim=[x-b.x,y-b.y-.35,z-b.z];
  const shot=seq=>shoot(seq,aim.map(v=>v/Math.hypot(...aim)));
  assert.equal(play('b',shot(2),4.3).fighters.a.hp,100);
  assert.equal(play('b',shot(3),4.61).fighters.a.hp,84);
  const move=room.update('a',at(x,z),{},6);
  assert.equal(move.arena.fighters.a.st,100);
});

test('solid cover stops a bolt, the fire cone and the radial ultimate, including a dash into it',()=>{
  const {room,play}=match();
  const {x,z}=WALLS[0];
  const a=place(room,'a',x,z-2);
  place(room,'b',x,z+2);
  const shot=play('a',shoot(2),4,a);
  assert.ok(shot.events[0].to[2]<z);
  assert.equal(shot.fighters.b.hp,100);
  const fire=play('a',{action:'flame',aim:[0,0,1],seq:3},5,a);
  assert.equal(fire.fighters.b.hp,100);
  assert.equal(fire.fighters.a.mp,75);
  const burst=play('a',{action:'burst',seq:4},7,a);
  assert.equal(burst.fighters.b.hp,100);
  assert.ok(burst.events.some(e=>e.kind==='burst'));
  const dash=play('a',{action:'dodge',seq:5,move:[0,1]},8,a);
  assert.ok(dash.fighters.a.z<z-.6);
  assert.ok(dash.fighters.a.warp>1);
  assert.equal(dash.fighters.a.st,75);
  const warp=play('a',{},9,at(x,z+15));
  assert.ok(warp.fighters.a.z<z-.6);
});

test('area attacks respect angle, distance, cost and cooldown; clones only reach nearby clients',()=>{
  const {room,play}=match();
  room.update('c',gate,join,0);
  room.update('d',gate,join,0);
  const a=place(room,'a',cx,cz);
  place(room,'b',cx,cz+6);
  place(room,'c',cx-8,cz);
  place(room,'d',cx,cz+20);
  const fire=play('a',{action:'flame',aim:[0,0,1],seq:2},4,a);
  assert.deepEqual(Object.values(fire.fighters).map(p=>p.hp),[100,70,100,100]);
  assert.equal(play('a',{action:'flame',aim:[0,0,1],seq:3},4.6,a).fighters.b.hp,70);
  room.roster.get('a').mp=59;
  assert.equal(play('a',{action:'burst',seq:4},4.7,a).events.length,0);
  const burst=play('a',{action:'burst',seq:5},6,a);
  assert.deepEqual(Object.values(burst.fighters).map(p=>p.hp),[100,20,50,100]);
  assert.ok(burst.fighters.a.mp<10);
  assert.equal(play('a',{action:'clone',seq:6},7,a).events.length,0);
  assert.equal(play('a',{action:'clone',seq:7},12,a).events[0].kind,'clone');
  assert.equal(room.update('far',at(1,1),null,12.1).arena,undefined);
  const live=room.update('observer',gate,null,12.2).arena;
  assert.deepEqual(live.events.map(e=>e.kind),['clone']);
  const late=room.update('late',gate,null,14).arena;
  assert.deepEqual(late.events,[]);
  assert.deepEqual(late.fighters.a.echo,live.fighters.a.echo);
  assert.equal(room.events.length,0);
  room.remove('a');
  const after=room.update('other',gate,null,14.3).arena;
  assert.ok(!after.fighters.a);
  assert.equal(after.events.length,0);
});

const summon={action:'clone',seq:2};
const swap=seq=>({action:'swap',seq});
const flame=(seq,aim=[0,0,1])=>({seq,action:'flame',aim});

test('moving and turning Q hits new contacts once without another cue, cost or cooldown',()=>{
  const {room,play}=match();
  room.update('c',gate,join,0);
  room.update('d',gate,join,0);
  const a=place(room,'a',cx,cz),step=at(cx,cz+2);
  place(room,'b',cx,cz+7);
  place(room,'c',cx+7,cz+2);
  place(room,'d',cx,cz+16.5);
  const begin=play('a',flame(2),4,a);
  assert.deepEqual(begin.events.map(e=>e.kind),['flame','hit']);
  assert.deepEqual(begin.fighters.a.jet,[2,0,0,1]);
  const moved=play('a',{aim:[0,0,99]},4.2,step);
  assert.deepEqual(moved.events.map(e=>[e.kind,e.target,e.from[2]]),[['hit','d',step.z]]);
  assert.deepEqual(moved.fighters.a.jet,[2,0,0,1]);
  const turned=play('a',{aim:[1.01,0,0]},4.32,step);
  assert.deepEqual(turned.events.map(e=>[e.kind,e.seq,e.target]),[['hit',2,'c']]);
  assert.deepEqual(turned.fighters.a.jet,[2,1,0,0]);
  const view=room.update('watch',gate,null,4.35).arena;
  assert.deepEqual(view.fighters.a.jet,[2,1,0,0]);
  assert.equal(view.events.filter(e=>e.kind==='flame').length,1);
  const again=play('a',flame(3),4.51,step);
  assert.deepEqual(again.events,[]);
  assert.deepEqual(Object.values(again.fighters).map(f=>f.hp),[100,70,70,70]);
  assert.equal(again.fighters.a.mp,75);
  assert.equal(room.roster.get('a').ready.flame,5.3);
  assert.equal(play('a',{},4.64,step).fighters.a.jet,undefined);
  assert.deepEqual(play('a',{aim:[1,0,0]},4.7,step).events,[]);
});

test('moving fire respects cover and a single block even when the guard drops',()=>{
  const {room,play}=match();
  const {x,z,w}=WALLS[0];
  const a=place(room,'a',x-w/2+1,z-2),lane=at(x-w/2-.56,z-2);
  const b=place(room,'b',lane.x,z+4,Math.PI);
  play('b',{shield:true},3.95,b);
  const start=play('a',flame(2),4,a);
  assert.deepEqual(start.events.map(e=>e.kind),['flame']);
  assert.ok(start.events[0].to[2]<z);
  const clear=play('a',{},4.21,lane);
  assert.deepEqual(clear.events.map(e=>[e.kind,e.from[0]]),[['block',lane.x]]);
  assert.deepEqual(play('a',{},4.28,lane).events,[]);
  play('b',{},4.38,b);
  const last=play('a',{},4.52,lane);
  assert.deepEqual(last.events,[]);
  assert.equal(last.fighters.b.hp,100);
});

test('the original moving echo sweeps independently and never burns its owner',()=>{
  const {room,play}=match();
  const a=place(room,'a',cx,cz);
  place(room,'b',cx,cz+20);
  play('a',summon,4,a);
  const start=play('a',flame(3),5,a);
  assert.deepEqual(start.events.map(e=>e.kind),['flame','flame']);
  const hit=play('a',{},5.3,a);
  assert.deepEqual(hit.events.map(e=>[e.kind,e.echo,e.damage,e.from[2]]),[['hit',1,9,cz+5.46]]);
  assert.equal(hit.fighters.a.mp,start.fighters.a.mp);
  const reverse=play('a',{aim:[0,0,-1]},5.4,a);
  assert.equal(reverse.fighters.a.hp,100);
  assert.deepEqual(reverse.events,[]);
  assert.deepEqual(play('a',{aim:[0,0,1]},5.5,a).events,[]);
  const expired=play('a',flame(4,[1,0,0]),18.88,a);
  assert.ok(expired.fighters.a.echo);
  place(room,'b',cx,cz+69);
  const after=play('a',{aim:[0,0,1]},19.05,a);
  assert.ok(after.fighters.a.jet&&!after.fighters.a.echo);
  assert.deepEqual(after.events,[]);
});

test('each Q source gets one contact and a later summon cannot duplicate a running jet',()=>{
  const {room,play}=match();
  const a=place(room,'a',cx,cz);
  place(room,'b',cx,cz+10);
  assert.equal(play('a',flame(2),4,a).fighters.b.hp,70);
  const summoned=play('a',{...summon,seq:3},4.2,a);
  assert.deepEqual(summoned.events.map(e=>e.kind),['clone']);
  assert.deepEqual(play('a',{},4.5,a).events,[]);
  const both=play('a',flame(4),5.4,a);
  assert.equal(both.fighters.b.hp,31);
  assert.deepEqual(both.events.filter(e=>e.kind==='hit').map(e=>e.damage),[30,9]);
  for(const t of [5.41,5.52,5.64,5.96])assert.deepEqual(play('a',{},t,a).events,[]);
});

test('flame stops on guard, dodge, swap, knockout, exit and a new round',()=>{
  for(const end of ['shield','dodge','swap','ko','leave','round']){
    const {room,play}=match();
    const a=place(room,'a',cx,cz);
    const b=place(room,'b',cx,cz+7,Math.PI);
    play('a',summon,3,a);
    const start=end==='round'?599.8:4.1;
    assert.ok(play('a',flame(3,[1,0,0]),start,a).fighters.a.jet);
    let stop;
    if(end==='ko'){
      room.roster.get('a').hp=1;
      stop=play('b',shoot(2,[0,0,-1]),start+.25,b);
      assert.equal(stop.fighters.a.hp,0);
    }else{
      const actions={shield:{shield:true},dodge:{action:'dodge',move:[1,0],seq:4},swap:swap(4),
        leave:{action:'leave',seq:4},round:{}};
      stop=play('a',actions[end],start+.25,a);
    }
    assert.equal(stop.fighters.a?.jet,undefined,end);
    const later=play('a',{aim:[0,0,1]},start+.43,a);
    assert.equal(later.fighters.b.hp,100,end);
    assert.equal(later.fighters.a?.jet,undefined,end);
  }
});

test('a grounded echo advances independently through turns, walking, jumps and dodges',()=>{
  const {room,play}=match();
  const a=place(room,'a',cx,cz);
  const first=play('a',summon,4,{...a,y:a.y+.54}).fighters.a;
  assert.equal(ECHO_TIME,15);
  assert.equal(ECHO_SPEED,4.2);
  assert.deepEqual(first.echo,[cx,cz,0,4,19]);
  assert.deepEqual(echoOrigins(first,4),[{x:cx,y:a.y,z:cz,side:1,yaw:0,moving:true}]);
  const turn=at(cx+1,cz,Math.PI/2);
  const owner=play('a',{action:'dodge',seq:3,move:[1,0]},5,turn).fighters.a;
  assert.deepEqual(owner.echo,first.echo);
  assert.equal(owner.x,cx+5.5);
  const [offset]=echoOrigins(owner,6);
  assert.equal(offset.x,cx);
  assert.equal(offset.z,cz+2*ECHO_SPEED);
  assert.equal(offset.y,floorAt(cx,offset.z));
  assert.deepEqual(echoOrigins(owner,19),[]);
  assert.deepEqual(echoOrigins({...owner,hp:0},10),[]);
});

test('an echo stops at cover or the edge and remains swappable until expiry',()=>{
  for(const {x,z,w,d} of WALLS){
    const {room,play}=match();
    const a=place(room,'a',x-(d>w?4:0),z-(d>w?0:4),d>w?Math.PI/2:0);
    const f=play('a',summon,4,a).fighters.a;
    const [rest]=echoOrigins(f,7);
    assert.equal(rest.moving,false);
    assert.ok(walkArena(rest.x,rest.z));
    assert.ok(Math.abs(Math.hypot(rest.x-x,rest.z-z)-Math.min(w,d)/2-.42)<.01);
    assert.deepEqual(echoOrigins(f,18.99),[rest]);
    const swapped=play('a',swap(3),18.9,a).fighters.a;
    assert.ok(Math.hypot(rest.x-swapped.x,rest.z-swapped.z)<.001);
    assert.equal(swapped.cloneUntil,0);
    assert.equal(swapped.cloneReady,19);
  }
  for(let i=0;i<24;i++){
    const yaw=i*Math.PI/12;
    const {room,play}=match();
    const a=place(room,'a',...edgePoint(yaw,-2),yaw);
    const [e]=echoOrigins(play('a',summon,4,a).fighters.a,5);
    assert.equal(e.moving,false);
    assert.ok(walkArena(e.x,e.z));
    assert.ok(Math.abs(edgeDistance(e.x,e.z)+.42)<.01);
  }
});

test('one swap consumes the echo for all clients, keeps aim and the summon deadline, and ignores stale poses',()=>{
  const {room,play,a,b}=match();
  const active=play('a',summon,4).fighters.a;
  assert.equal(active.cloneReady,19);
  assert.equal(play('a',swap(3),4.8).events.length,0);
  const turn=at(a.x-1,a.z,Math.PI);
  const changed=room.update('a',turn,{...swap(4),to:[99,0,99],echo:[0,0,0,0,999]},5);
  const f=changed.arena.fighters.a;
  assert.equal(f.warp,2);
  assert.equal(f.mp,76);
  assert.equal(f.cloneReady,19);
  assert.deepEqual([f.cloneUntil,f.echo,f.swapReady],[0,undefined,undefined]);
  assert.equal(changed.pose.yaw,Math.PI);
  assert.deepEqual([f.x,f.z],[a.x,a.z+4.2]);
  assert.deepEqual(echoOrigins(f,5),[]);
  const [event]=changed.arena.events;
  assert.equal(event.kind,'swap');
  assert.deepEqual(event.to,[f.x,f.y,f.z]);
  assert.deepEqual([event.from[0],event.from[2]],[turn.x,turn.z]);
  for(const id of ['b','observer']){
    const seen=room.update(id,id==='b'?b:gate,null,5).arena;
    assert.deepEqual(seen.fighters.a,f);
    assert.deepEqual(seen.events,[event]);
  }
  const old=play('a',shoot(5),5.15,turn);
  assert.deepEqual([old.fighters.a.x,old.fighters.a.z],[f.x,f.z]);
  assert.equal(old.events.length,0);
  const next=changed.pose;
  assert.equal(play('a',swap(6),5.99,next).events.length,0);
  const second=room.update('a',next,{...swap(7),echo:active.echo,cloneUntil:999},6);
  assert.deepEqual([second.pose.x,second.pose.z],[f.x,f.z]);
  assert.deepEqual(second.arena.events,[]);
  for(const [i,action] of ['bolt','flame','burst'].entries()){
    const volley=play('a',{action,aim:[0,0,1],seq:8+i},6.5+i,next);
    assert.equal(volley.events.filter(e=>e.kind===action).length,1);
    assert.ok(volley.events.every(e=>!e.echo));
  }
  assert.deepEqual(play('a',{...summon,seq:11},18.99,next).events,[]);
  const end=play('a',swap(12),19,next);
  assert.equal(end.events.length,0);
  assert.equal(end.fighters.a.cloneReady,undefined);
  assert.equal(end.fighters.a.echo,undefined);
  assert.equal(end.fighters.a.swapReady,undefined);
  assert.equal(play('a',{...summon,seq:13},19,next).fighters.a.cloneUntil,19+ECHO_TIME);
});

test('one F grants a single echo for fifteen seconds, no forged, duplicate or recursive echoes',()=>{
  const {play,room}=match();
  const solo=play('a',{...shoot(2),cloneUntil:999,echo:[0,0,0,0,999]},4);
  assert.equal(solo.fighters.b.hp,84);
  assert.equal(solo.fighters.a.cloneUntil,0);
  const began=play('a',{action:'clone',seq:3},5);
  assert.equal(began.fighters.a.cloneUntil,20);
  assert.equal(began.fighters.a.mp,75);
  assert.deepEqual(began.events.map(e=>e.kind),['clone']);
  const volley=play('a',shoot(4),5.2);
  const impacts=volley.events.filter(e=>e.kind==='hit');
  assert.deepEqual(impacts.map(e=>[e.echo,e.damage]),[[undefined,16],[1,5]]);
  assert.equal(volley.fighters.b.hp,63);
  assert.equal(volley.fighters.a.mp,75);
  assert.equal(volley.events.length,4);
  assert.ok(volley.events.every(e=>e.seq===4&&e.owner==='a'&&e.time===5.2));
  assert.equal(play('a',shoot(4),5.5).events.length,0);
  assert.equal(play('a',{action:'clone',seq:5},6).events.length,0);
  const late=room.update('observer',gate,{},19.9).arena;
  assert.equal(late.fighters.a.cloneUntil,20);
  assert.deepEqual(late.fighters.a.echo,began.fighters.a.echo);
  const expired=play('a',shoot(6),20);
  assert.equal(expired.fighters.a.cloneUntil,0);
  assert.equal(expired.fighters.b.hp,47);
  assert.equal(expired.events.length,2);
  assert.equal(room.update('other',gate,{},20.95).arena.events.length,0);
});

test('each burst observes the angle of the shield from its own position',()=>{
  const {play,room}=match();
  const a=place(room,'a',cx,cz);
  const b=place(room,'b',cx,cz+6,Math.PI);
  play('a',summon,4,a);
  play('b',{shield:true},4.1,b);
  const shot=play('a',{action:'burst',seq:3},6,a);
  assert.deepEqual(shot.events.filter(e=>e.kind==='block').map(e=>e.echo),[undefined]);
  assert.deepEqual(shot.events.filter(e=>e.kind==='hit').map(e=>e.echo),[1]);
  assert.equal(shot.fighters.b.hp,85);
});

test('an echo held behind cover cannot hit through the wall, even if the owner steps clear',()=>{
  for(const action of ['bolt','flame','burst']){
    const {play,room}=match();
    const {x,z,w}=WALLS[0];
    const a=place(room,'a',x-w/2+1,z-2);
    const lane=at(x-w/2-.56,z-2);
    place(room,'b',lane.x,z+4);
    play('a',summon,4,a);
    const result=play('a',{action,seq:3,aim:[0,0,1]},5,lane);
    assert.equal(result.events.filter(e=>e.kind==='hit').length,1);
    const [original,mirror]=result.events.filter(e=>e.kind===action);
    assert.equal(original.from[0],lane.x);
    assert.equal(mirror.from[0],a.x);
    assert.ok(mirror.to[2]<z);
    assert.equal(mirror.echo,1);
  }
});

test('Q, R and primary fire in parallel from independent positions at exactly the base cost',()=>{
  for(const [action,cost,damage] of [['flame',25,30],['burst',60,50],['bolt',0,16]]){
    const {room,play}=match();
    const a=place(room,'a',cx,cz);
    place(room,'b',cx,cz+22);
    play('a',summon,4,a);
    const f=room.roster.get('a');
    f.mp=cost;f.regenMp=10;
    const shot=play('a',{action,seq:3,aim:[0,0,1]},8,at(cx+2,cz));
    const acts=shot.events.filter(e=>e.kind===action);
    assert.equal(acts.length,2);
    const [original,mirror]=acts;
    assert.equal(original.from[0],cx+2);
    assert.equal(mirror.from[0],cx);
    assert.equal(mirror.from[2],cz+16.8);
    assert.equal(mirror.to[0],mirror.from[0]);
    assert.equal(original.to[0],original.from[0]);
    assert.equal(mirror.time,original.time);
    assert.equal(mirror.seq,original.seq);
    assert.equal(shot.fighters.b.hp,100-Math.round(.3*damage));
    assert.equal(shot.fighters.a.mp,0);
    assert.equal(shot.fighters.a.ammo,AMMO-(action==='bolt'?1:0));
  }
});

test('a simultaneous echo KO counts once, removes the defeated echo, and exit ends the other echo',()=>{
  const {room,play}=match();
  play('a',summon,4);
  play('b',summon,4);
  room.roster.get('b').hp=19;
  const shot=play('a',shoot(3),4.2);
  assert.equal(shot.fighters.a.kills,1);
  assert.equal(shot.fighters.b.deaths,1);
  assert.equal(shot.fighters.b.cloneUntil,0);
  assert.equal(shot.fighters.b.cloneReady,undefined);
  assert.deepEqual(shot.events.filter(e=>e.kind==='hit').map(e=>e.damage),[16,3]);
  assert.equal(shot.events.filter(e=>e.kind==='clone'&&e.owner==='b').length,0);
  assert.equal(play('b',{},7.3).fighters.b.cloneUntil,0);
  play('a',{seq:4,action:'leave'},7.5);
  const observer=room.update('observer',gate,{},7.7).arena;
  assert.ok(!observer.fighters.a);
  assert.equal(observer.events.length,0);
});

test('a KO awards one point and respawns the player after 3s with full resources and protection',()=>{
  const {play,room,a}=match();
  for(let i=0;i<7;i++)play('a',shoot(i+2),4+i*.3);
  const ko=play('a',shoot(9),6.1);
  assert.equal(ko.fighters.a.streak,1);
  assert.equal(ko.fighters.a.kills,1);
  assert.equal(ko.fighters.b.hp,0);
  assert.equal(ko.fighters.b.deaths,1);
  assert.equal(ko.fighters.b.respawn,8.8);
  assert.equal(play('b',shoot(2,[0,0,-1]),8.7).fighters.a.hp,100);
  const revived=play('b',{},8.9).fighters.b;
  assert.deepEqual([revived.hp,revived.mp,revived.st,revived.warp],[100,100,100,2]);
  assert.ok(revived.protect>11.8);
  assert.ok(walkArena(revived.x,revived.z));
  assert.equal(revived.deaths,1);
  room.remove('b');
  assert.ok(!play('a',{},9,a).fighters.b);
});

test('a different connection triggers respawn, and the old pose cannot undo it or fire',()=>{
  const {play,room,b}=match();
  const f=room.roster.get('b');
  Object.assign(f,{hp:1,ammo:0,reloadUntil:4.7,mp:20,st:6});
  const out=play('a',shoot(2),4).fighters.b;
  assert.equal(RESPAWN,3);
  assert.deepEqual([out.hp,out.reloadUntil,out.respawn],[0,0,7]);
  assert.equal(play('a',{},6.999).fighters.b.hp,0);
  room.update('far',at(1,1),null,7);
  assert.equal(f.hp,100);
  const revived=room.update('observer',gate,null,7.01).arena.fighters.b;
  assert.deepEqual([revived.mp,revived.st,revived.ammo,revived.reloadUntil,revived.protect],[100,100,8,0,10]);
  const stale=room.update('b',b,shoot(2),7.4);
  assert.deepEqual(stale.arena.fighters.b,revived);
  assert.deepEqual([stale.pose.x,stale.pose.z],[f.x,f.z]);
  assert.equal(stale.arena.events.length,0);
  const attack=room.update('b',stale.pose,shoot(3),7.55).arena.fighters.b;
  assert.equal(attack.protect,0);
  assert.equal(attack.ammo,7);
});

test('late arrivals share the deadline and a remote update safely rolls everyone into the next round',()=>{
  const room=new Arena();
  assert.equal(ROUND_TIME,600);
  assert.equal(room.update('watch',gate,null,10).arena.roundEnd,0);
  const a=room.update('a',gate,join,30);
  const b=room.update('b',gate,join,330);
  assert.equal(a.arena.roundEnd,630);
  assert.equal(b.arena.roundEnd,630);
  room.update('a',a.pose,summon,628);
  room.roster.get('b').hp=16;
  room.roster.get('a').ammo=1;
  const before=room.update('a',a.pose,shoot(3),629).arena.fighters;
  assert.equal(before.b.respawn,632);
  assert.equal(before.a.cloneUntil,643);
  assert.equal(before.a.kills,1);
  assert.equal(before.a.ammo,0);
  const old=room.update('watch',gate,null,629.8).arena.events.at(-1).id;
  assert.equal(room.update('a',a.pose,{shield:true},629.99).arena.fighters.a.shield,true);
  assert.equal(room.update('far',at(1,1),null,630).arena,undefined);
  const state=room.update('watch',gate,null,630.01).arena;
  assert.equal(state.roundEnd,1230);
  assert.deepEqual(state.events,[]);
  assert.deepEqual(Object.keys(state.fighters),['a','b']);
  const {a:one,b:two}=state.fighters;
  assert.ok(Math.hypot(one.x-two.x,one.z-two.z)>5);
  for(const f of [one,two]){
    assert.ok(walkArena(f.x,f.z));
    assert.deepEqual([f.hp,f.mp,f.st,f.ammo,f.reloadUntil,f.shield],[100,100,100,8,0,false]);
    assert.deepEqual([f.kills,f.deaths,f.streak,f.respawn,f.protect,f.warp],[0,0,0,0,633,2]);
    assert.deepEqual([f.cloneUntil,f.echo,f.swapReady,f.cloneReady],[0,undefined,undefined,undefined]);
  }
  const stale=room.update('a',a.pose,shoot(4),630.1);
  assert.deepEqual(stale.arena.fighters.a,one);
  assert.deepEqual(stale.arena.events,[]);
  const fresh=room.update('a',stale.pose,{...summon,seq:5},630.2).arena;
  assert.equal(fresh.fighters.a.cloneUntil,645.2);
  assert.ok(fresh.events[0].id>old);
  assert.deepEqual(room.update('watch',gate,null,630.3).arena.events,fresh.events);
  assert.deepEqual(room.update('watch',gate,null,630.4).arena.events,[]);
  assert.equal(room.update('watch',gate,null,632).arena.fighters.b.warp,2);
});

test('idle rounds skip elapsed deadlines and the clock stops on final exit or disconnect',()=>{
  const {room,a}=match();
  const idle=room.update('a',a,shoot(2),1825).arena;
  assert.equal(idle.roundEnd,2400);
  assert.equal(idle.fighters.a.warp,2);
  assert.deepEqual(idle.events,[]);
  room.remove('b');
  assert.equal(room.roundEnd,2400);
  assert.equal(room.update('a',a,{action:'leave',seq:3},1826).arena.roundEnd,0);
  assert.equal(room.update('c',gate,join,1827).arena.roundEnd,2427);
  room.remove('c');
  assert.equal(room.update('watch',gate,null,1900).arena.roundEnd,0);
});
