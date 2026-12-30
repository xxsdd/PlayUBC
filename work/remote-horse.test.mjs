import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Presence} from './cloudflare/presence.mjs';
import {remoteHorse} from './remote-horse.js';
import {Group,Vector3} from 'three';

const hooks=registerHooks({resolve(specifier,context,next){
  if(specifier==='cloudflare:workers')return {url:'data:text/javascript,export class DurableObject {}',shortCircuit:true};
  return next(specifier,context);
}});
const {parsePose}=await import('./cloudflare/worker.mjs');
hooks.deregister();
const base={mode:'horse',x:7,y:88,z:17,yaw:.8};
const parse=data=>parsePose(JSON.stringify({...base,...data}));

test('old and new horse poses work, invalid modes and out-of-bounds inputs still fail',()=>{
  assert.deepEqual(parse({}).pose,base);
  assert.deepEqual(parse({rear:0}).pose,base);
  assert.equal(parse({rear:100}).pose.rear,100);
  assert.equal(parse({rear:98,mode:'walk'}).pose.rear,undefined);
  for(const rear of [-1,101,.4,null,true,'1'])assert.equal(parse({rear}),null);
  assert.equal(parse({mode:'unknown'}),null);
  assert.equal(parse({x:1e9}),null);
});

test('stationary rearing and lowering both make it into the room delta',()=>{
  const room=new Presence();
  for(const rear of [0,68,100,0]){
    const cursor=room.version;
    room.update('rider',parse({rear}).pose);
    assert.equal(room.snapshot('viewer',cursor).players.rider.rear??0,rear);
    room.update('rider',parse({rear}).pose);
    assert.equal(room.version,cursor+1);
  }
});

test('two riding guests share geometry but have independent poses and no doubled world transforms',()=>{
  function mount(){
    const group=new Group(),hand={position:new Vector3()};
    const model=remoteHorse(()=>88,{group,equestrian:()=>[{hand},{hand}]});
    const rider=new Group();
    rider.position.set(7,88,17);rider.rotation.y=.8;rider.add(model.root);
    const withers=model.root.getObjectByName('Withers & back');
    const meshes=[];
    model.root.traverse(o=>{if(o.isMesh)meshes.push(o)});
    return {model,rider,meshes,withers};
  }
  const a=mount(),b=mount();
  assert.ok(a.meshes.length>20);
  a.meshes.forEach((o,i)=>{assert.notEqual(o,b.meshes[i]);assert.equal(o.geometry,b.meshes[i].geometry)});
  const step=(v,lift)=>v.model.step(v.rider.position,.8,.05,lift,false);
  step(a,100);step(b,0);
  assert.ok(a.withers.rotation.x<-.45);
  assert.ok(Math.abs(b.withers.rotation.x)<.01);
  b.rider.position.set(7.1,88.6,17.1);step(b,0);
  const p=b.withers.getWorldPosition(new Vector3());
  assert.ok(Math.abs(p.y-89.78)<.1);
  assert.equal(p.x,7.1);assert.equal(p.z,17.1);
  for(const v of [a,b]){
    v.rider.updateMatrixWorld();
    assert.ok(v.meshes.every(m=>m.matrixWorld.elements.every(Number.isFinite)));
  }
});
