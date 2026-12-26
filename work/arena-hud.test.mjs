import {test} from 'node:test';
import assert from 'node:assert/strict';
import {skillReadout} from './arena-hud.js';
import {AMMO,RELOAD,COOLDOWN,ECHO_TIME,floorAt,echoOrigins} from './arena-rules.js';
import {Arena} from './cloudflare/arena.mjs';
import {approach} from './arena-play.js';

const f={hp:100,mp:100,st:100,ammo:AMMO};
test('the strip quotes exactly one shared echo charge and keeps the base skill usable',()=>{
  for(const [id,base,extra] of [['bolt',0,3],['flame',25,7],['burst',60,10]]){
    const read=(mp,echo=true)=>skillReadout(id,{...f,mp},1,{},echo);
    assert.equal(read(100).cost,id==='bolt'?'8/8 +3 MP':base+'+'+extra+' MP');
    assert.equal(read(base+extra).lit,true);
    assert.equal(read(base+extra-1).lit,false);
    assert.equal(read(base).cost,read(100,false).cost);
    assert.equal(read(base).low,false);
    if(base)assert.equal(read(base-1).low,true);
  }
  assert.equal(skillReadout('guard',{...f,shield:true},1,{}).cost,'9 STA/s');
  assert.equal(skillReadout('dodge',{...f,st:24},1,{}).low,true);
  assert.equal(skillReadout('clone',f,1,{}).cost,'25 MP');
});
test('reload, active echoes and cooldowns have independent room deadlines',()=>{
  const now=7203.81,ends={clone:now+COOLDOWN.clone,flame:now+COOLDOWN.flame,bolt:now+.25};
  const state={...f,ammo:0,reloadUntil:now+RELOAD,cloneUntil:now+ECHO_TIME};
  const read=(id,elapsed=0)=>skillReadout(id,state,now+elapsed,ends);
  assert.equal(read('bolt').timer,'1.6');
  assert.equal(read('bolt',RELOAD/2).sweep,50);
  assert.equal(read('bolt',RELOAD).timer,'');
  assert.equal(read('clone').timer,'5.0s');
  assert.equal(read('clone',ECHO_TIME).timer,'2.0');
  assert.equal(read('clone',COOLDOWN.clone).sweep,0);
  assert.equal(read('flame').timer,'1.3');
  assert.equal(read('flame',COOLDOWN.flame).timer,'');
  assert.equal(read('burst').sweep,0);
  assert.equal(skillReadout('bolt',f,now,ends).timer,'');
});
test('an actual room charges the previewed cost for the caster and both visible echoes',()=>{
  for(const [action,cost] of [['bolt',3],['flame',32],['burst',70]]){
    const room=new Arena(),[x,z]=approach;
    const {pose}=room.update('player',{x,y:floorAt(x,z),z,yaw:0,mode:'walk'},{action:'join',seq:1},0);
    const cast=room.update('player',pose,{action:'clone',seq:2},1).arena.fighters.player;
    const count=echoOrigins(cast,1.2).length;
    assert.equal(count,2);
    const preview=skillReadout(action,cast,1.2,{},count>0);
    assert.ok(preview.lit&&!preview.low);
    const spent=room.update('player',pose,{action,aim:[0,0,1],seq:3},1.2).arena.fighters.player;
    assert.equal(cast.mp-spent.mp,cost);
    assert.equal(spent.ammo,AMMO-Number(action==='bolt'));
  }
});
