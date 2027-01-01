import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {tourFlight} from './tour-flight.js';

const bundle=buildSync({
  absWorkingDir:fileURLToPath(new URL('.',import.meta.url)),entryPoints:['scene-doors.js'],
  platform:'node',bundle:true,format:'cjs',write:false,
  external:['./scene-room.js','./scene-registry.js']
});
const make=new Function('module','require','performance','location','setTimeout','clearTimeout','console',
  bundle.outputFiles[0].text);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(drone=false){
  const mod={},requests=[],timers=new Map();
  let now=0,disposed=0;
  const info={site:'AMS Student Nest',id:'test',bounds:[-4,-4,4,4],solids:[],spawn:[0,0,0,0]};
  const createRoom=(_,signal)=>new Promise((resolve,reject)=>requests.push({signal,reject,
    done:()=>resolve({info,at:[0,0],dispose:()=>disposed++})}));
  make(mod,()=>({scenes:[info],createRoom}),{now:()=>now},{search:'?door=test'},
    (fn,ms)=>timers.set(fn,now+ms)&&fn,fn=>timers.delete(fn),{warn(){}});
  const player={p:[0,0],mode:'walk',yaw:0,pitch:0};
  const terrain={x:-500,z:-500,step:1,nx:1001,nz:1001};
  const flight=tourFlight(player,{terrain},()=>true,()=>false,()=>0);
  const doors=mod.exports.sceneDoors(player,()=>{},()=>{},flight);
  if(drone)flight.toggle(false);
  const tick=ms=>{
    now+=ms;
    for(const [fn,deadline] of timers)if(now>=deadline){timers.delete(fn);fn()}
    doors.prepare(true);
  };
  const step=delta=>doors.step(delta*Math.sin(player.yaw),delta*Math.cos(player.yaw));
  return {player,flight,doors,tick,step,requests,disposed:()=>disposed};
}

test('preload retries are capped and reset only after leaving the approach',async()=>{
  const {tick,requests,player,doors}=fixture();
  tick(0);
  for(const [index,delay] of [[0,1200],[1,4800],[2,60000]]){
    requests[index].reject(Error('offline'));await flush();
    tick(delay-1);
    assert.equal(requests.length,index+1);
    tick(1);
  }
  assert.equal(requests.length,3);
  const p=player.p;player.p=[0,0];tick(1);player.p=p;tick(1);
  requests[3].done();await flush();
  assert.ok(doors.preview);
  doors.interact();assert.equal(doors.state().active,'test');
  assert.equal(requests.length,4);
});
test('backing away cancels a pending room and releases a late decoder',async()=>{
  const {tick,doors,step,requests,player,disposed}=fixture();
  tick(0);step(.6);
  const at=player.p.slice(),yaw=player.yaw;
  assert.ok(doors.loading);assert.ok(step(.1));
  assert.equal(step(-.04),false);
  assert.equal(player.yaw,yaw);assert.deepEqual(player.p,at);
  assert.ok(requests[0].signal.aborted);
  requests[0].done();await flush();tick(99999);
  assert.equal(disposed(),1);assert.equal(requests.length,1);
  assert.equal(doors.busy,false);
  step(.1);assert.equal(requests.length,2);
  requests[1].done();await flush();assert.equal(doors.state().active,'test');
});
test('a loading drone can reverse without changing its launch pose',()=>{
  const {flight,player,tick,doors,step,requests}=fixture(true);
  const body=flight.body.p.slice();
  tick(0);step(.6);
  const at=player.p.slice();
  flight.advance(.1,1,0,0,false,doors);assert.deepEqual(player.p,at);
  flight.advance(.1,-1,0,0,false,doors);
  assert.equal(doors.busy,false);assert.notDeepEqual(player.p,at);
  assert.deepEqual(flight.body.p,body);assert.ok(requests[0].signal.aborted);
});
test('a stalled preload expires and failed entry cannot flood requests',async()=>{
  const {tick,doors,requests,step}=fixture();
  tick(0);tick(30000);assert.ok(requests[0].signal.aborted);
  tick(1200);step(.6);
  requests[1].reject(Error('offline'));await flush();
  assert.equal(doors.busy,false);
  for(let i=0;i<100;i++)step(.04);
  assert.equal(requests.length,2);
  doors.interact();tick(30000);assert.equal(doors.busy,false);
  assert.ok(requests[2].signal.aborted);
});
