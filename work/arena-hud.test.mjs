import {test} from 'node:test';
import assert from 'node:assert/strict';
import {skillReadout} from './arena-hud.js';
import {AMMO,RELOAD,COOLDOWN,ECHO_TIME,floorAt,echoOrigins} from './arena-rules.js';
import {Arena} from './cloudflare/arena.mjs';
import {approach} from './arena-play.js';

const f={hp:100,mp:100,st:100,ammo:AMMO};
test('the strip quotes the same base cost with or without a moving echo',()=>{
  for(const [id,cost] of [['bolt','8/8'],['flame','25 MP'],['burst','60 MP']]){
    const active={...f,echo:[165,1445,0,0,15],cloneUntil:15};
    assert.equal(skillReadout(id,f,1,{}).cost,cost);
    assert.equal(skillReadout(id,active,1,{}).cost,cost);
    assert.equal(skillReadout(id,{...active,mp:0},1,{}).low,id!=='bolt');
  }
  assert.equal(skillReadout('guard',{...f,shield:true},1,{}).cost,'9 STA/s');
  assert.equal(skillReadout('dodge',{...f,st:24},1,{}).low,true);
  assert.equal(skillReadout('clone',f,1,{}).cost,'25 MP');
});
test('reload, active echoes and cooldowns have independent room deadlines',()=>{
  const now=7203.81,ends={clone:now+COOLDOWN.clone,flame:now+COOLDOWN.flame,bolt:now+.25};
  const state={...f,ammo:0,reloadUntil:now+RELOAD,echo:[165,1445,0,now,now+15],swapReady:now+1,cloneUntil:now+ECHO_TIME};
  const read=(id,elapsed=0)=>skillReadout(id,state,now+elapsed,ends);
  assert.equal(read('bolt').timer,'1.6');
  assert.equal(read('bolt',RELOAD/2).sweep,50);
  assert.equal(read('bolt',RELOAD).timer,'');
  assert.equal(read('clone').cost,'15.0s');
  assert.equal(read('clone').timer,'1.0');
  assert.equal(read('clone',2).timer,'');
  assert.equal(read('clone',2).lit,true);
  assert.equal(read('clone',ECHO_TIME).cost,'25 MP');
  assert.equal(read('clone',COOLDOWN.clone).sweep,0);
  assert.equal(read('flame').timer,'1.3');
  assert.equal(read('flame',COOLDOWN.flame).timer,'');
  assert.equal(read('burst').sweep,0);
  assert.equal(skillReadout('bolt',f,now,ends).timer,'');
  const swapped={...f,cloneUntil:0,cloneReady:now+ECHO_TIME};
  const slot=skillReadout('clone',swapped,now+3,{});
  assert.deepEqual([slot.lit,slot.cost,slot.timer,slot.sweep],[false,'25 MP','12.0',80]);
  assert.equal(skillReadout('clone',swapped,now+15,{}).timer,'');
  assert.equal(skillReadout('clone',f,now+3,ends).timer,'12.0');
});
test('an actual room charges the previewed cost for the caster and a single independent echo',()=>{
  for(const [action,cost] of [['bolt',0],['flame',25],['burst',60]]){
    const room=new Arena(),[x,z]=approach;
    const {pose}=room.update('player',{x,y:floorAt(x,z),z,yaw:0,mode:'walk'},{action:'join',seq:1},0);
    const cast=room.update('player',pose,{action:'clone',seq:2},1).arena.fighters.player;
    const count=echoOrigins(cast,1.2).length;
    assert.equal(count,1);
    const preview=skillReadout(action,cast,1.2,{});
    assert.ok(!preview.low);
    const spent=room.update('player',pose,{action,aim:[0,0,1],seq:3},1.2).arena.fighters.player;
    assert.equal(cast.mp-spent.mp,cost);
    assert.equal(spent.ammo,AMMO-Number(action==='bolt'));
  }
});
