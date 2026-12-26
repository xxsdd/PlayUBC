import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Arena} from './arena.mjs';
import {CENTER,WALLS,floorAt,radial,walkArena,wallRange,echoOrigins,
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
    assert.equal(volley.events.filter(e=>e.kind==='bolt').length,3);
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
  assert.deepEqual(room.update('observer',gate,null,14).arena.events.map(e=>e.kind),['clone']);
  room.remove('a');
  const after=room.update('other',gate,null,14.3).arena;
  assert.ok(!after.fighters.a);
  assert.equal(after.events.length,0);
});

const summon={action:'clone',seq:2};
test('formation follows jump and heading, staying within the ring and on the near side of walls',()=>{
  const f={...at(cx,cz),cloneUntil:10};
  f.y+=.55;
  const pair=echoOrigins(f,5);
  assert.deepEqual(pair.map(e=>[e.side,e.x,e.z]),[[-1,cx-1.5,cz+.45],[1,cx+1.5,cz+.45]]);
  for(const e of pair)assert.ok(Math.abs(e.y-floorAt(e.x,e.z)-.55)<.001);
  assert.deepEqual(echoOrigins(f,10),[]);
  assert.deepEqual(echoOrigins({...f,hp:0},5),[]);
  const {x,z}=WALLS[0];
  Object.assign(f,at(x,z-.72,Math.PI/2));
  const flank=echoOrigins(f,5);
  assert.deepEqual(flank.map(e=>e.side),[1]);
  for(const p of [f,at(...edgePoint(Math.PI/2,-.43)),at(...edgePoint(Math.PI,-.43))]){
    for(let j=0;j<24;j++){
      const owner={...p,cloneUntil:10,yaw:j*Math.PI/12};
      for(const e of echoOrigins(owner,5)){
        assert.ok(walkArena(e.x,e.z));
        assert.ok(Math.hypot(e.x-p.x,e.z-p.z)>=.89);
        assert.equal(wallRange([p.x,p.y+1,p.z],[e.x-p.x,e.y-p.y,e.z-p.z],1),1);
      }
    }
  }
});

test('one F grants a pair for exactly five seconds, no forged, duplicate or recursive echoes',()=>{
  const {play,room}=match();
  const solo=play('a',{...shoot(2),cloneUntil:999,echo:1},4);
  assert.equal(solo.fighters.b.hp,84);
  assert.equal(solo.fighters.a.cloneUntil,0);
  const began=play('a',{action:'clone',seq:3},5);
  assert.equal(began.fighters.a.cloneUntil,10);
  assert.equal(began.fighters.a.mp,75);
  assert.deepEqual(began.events.map(e=>e.kind),['clone']);
  const volley=play('a',shoot(4),5.2);
  const impacts=volley.events.filter(e=>e.kind==='hit');
  assert.deepEqual(impacts.map(e=>[e.echo,e.damage]),[[undefined,16],[-1,5],[1,5]]);
  assert.equal(volley.fighters.b.hp,58);
  assert.equal(volley.fighters.a.mp,72);
  assert.equal(volley.events.length,6);
  assert.ok(volley.events.every(e=>e.seq===4&&e.owner==='a'&&e.time===5.2));
  assert.equal(play('a',shoot(4),5.5).events.length,0);
  assert.equal(play('a',{action:'clone',seq:5},6).events.length,0);
  const late=room.update('observer',gate,{},9.9).arena;
  assert.deepEqual(late.events.map(e=>e.kind),['clone']);
  const expired=play('a',shoot(6),10);
  assert.equal(expired.fighters.a.cloneUntil,0);
  assert.equal(expired.fighters.b.hp,42);
  assert.equal(expired.events.length,2);
  assert.equal(room.update('other',gate,{},10.95).arena.events.length,0);
});

test('each mirror observes the angle of the shield from its own position',()=>{
  const {play,room}=match();
  const a=place(room,'a',cx,cz);
  const b=place(room,'b',cx,cz+6,Math.PI*.60);
  play('a',summon,4,a);
  play('b',{shield:true},4.1,b);
  const shot=play('a',shoot(3),4.2,a);
  assert.deepEqual(shot.events.filter(e=>e.kind==='block').map(e=>e.echo),[undefined,1]);
  assert.deepEqual(shot.events.filter(e=>e.kind==='hit').map(e=>e.echo),[-1]);
  assert.equal(shot.fighters.b.hp,95);
});

test('a covered echo cannot hit through the wall, even if the owner has a clear line',()=>{
  const {play,room}=match();
  const {x,z,w}=WALLS[0];
  const a=place(room,'a',x-w/2-.5,z-2);
  place(room,'b',a.x,z+4);
  play('a',summon,4,a);
  const volley=play('a',shoot(3),4.2,a);
  assert.equal(volley.fighters.b.hp,79);
  assert.ok(volley.events.find(e=>e.kind==='bolt'&&e.echo===1).to[2]<z);
  const fire=play('a',{action:'flame',seq:4,aim:[0,0,1]},4.5,a);
  assert.equal(fire.fighters.b.hp,40);
  assert.equal(fire.fighters.a.mp,40);
  const miss=play('a',shoot(5,[0,0,-1]),4.8,a);
  assert.equal(miss.fighters.b.hp,40);
});

test('Q and R emit separate area attacks; low mana falls back to the unmodified base skill',()=>{
  for(const [action,cost,damage] of [['flame',25,30],['burst',60,50],['bolt',0,16]]){
    for(const full of [true,false]){
      const {room,play}=match();
      const a=place(room,'a',cx,cz);
      place(room,'b',cx,cz+7);
      play('a',summon,4,a);
      if(!full)room.roster.get('a').mp=cost;
      const shot=play('a',{action,seq:3,aim:[0,0,1]},4.2,a);
      const count=full?3:1;
      assert.equal(shot.events.filter(e=>e.kind===action).length,count);
      assert.equal(shot.fighters.b.hp,100-damage-(count-1)*Math.round(.3*damage));
      assert.equal(shot.fighters.a.mp,full?75-cost-({bolt:3,flame:7,burst:10})[action]:0);
    }
  }
});

test('a simultaneous echo KO counts once, removes the defeated pair, and exit ends the other pair',()=>{
  const {room,play}=match();
  play('a',summon,4);
  play('b',summon,4);
  room.roster.get('b').hp=19;
  const shot=play('a',shoot(3),4.2);
  assert.equal(shot.fighters.a.kills,1);
  assert.equal(shot.fighters.b.deaths,1);
  assert.equal(shot.fighters.b.cloneUntil,0);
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
