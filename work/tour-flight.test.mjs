import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {catalog,read} from '../tools/scenes.cjs';
import {roomFlight} from './room-flight.js';
import {tourFlight} from './tour-flight.js';
import {GLTFLoader} from './scene-loader.js';

test('the drone keeps the network body at launch and checks doors even during a fast frame',()=>{
  const player={p:[1,2],mode:'walk',yaw:0,pitch:.3};
  const world={terrain:{x:-32,z:-32,nx:65,nz:65,step:1},buildings:[]};
  const flight=tourFlight(player,world,()=>true,()=>false,()=>0);
  assert.equal(flight.toggle(true),false);
  const doors={step(x,z){
    assert.ok(Math.abs(z)<.141);
    return player.p[1]+z>=3;
  }};
  flight.advance(.15,1,0,0,true,doors);
  assert.ok(player.p[1]>2.85&&player.p[1]<3);
  assert.deepEqual(flight.body.p,[1,2]);
  flight.advance(.25,0,0,1,true,doors);
  assert.ok(flight.height>3);
  const p=player.p.slice();
  flight.advance(.1,1,0,0,false,{loading:true});
  assert.deepEqual(player.p,p);
  player.yaw+=1;
  assert.equal(flight.toggle(false),true);
  assert.equal(flight.active,false);
  assert.equal(player.yaw,0);
  assert.deepEqual(player.p,[1,2]);
});

test('a flying camera clears furniture but cannot tunnel through glass or the ceiling',()=>{
  const model=new T.Group(),at=[0,0];
  for(const [y,z,w,h,depth] of [[.5,1,2,1,.35],[2,2,4,4,.008],[4,0,1000,.1,1000]]){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,depth),new T.MeshBasicMaterial());
    if(z===2){mesh.material.name='Window glass';mesh.material.transparent=true}
    mesh.position.set(0,y,z);model.add(mesh);
  }
  const fly=roomFlight(model,{bounds:[-80,-80,80,80]},at);
  assert.equal(fly(.65,0,0,1.4),.65);
  assert.equal(at[1],0);
  assert.equal(fly(.65,0,1,1.4),1.65);
  assert.equal(at[1],1.4);
  fly(1.65,0,0,2);
  assert.equal(at[1],1.4);
  assert.equal(fly(3.6,0,.3,0),3.6);
});

test('published models have unobstructed arrivals and real transparent panes where glazed',async t=>{
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  t.after(()=>{delete globalThis.self;delete globalThis.createImageBitmap});
  for(const info of catalog(false,'fixture')){
    const {model}=read(info.id);
    const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(model).buffer,'');
    let glass=0;
    scene.traverse(o=>{
      if(!o.isMesh||o.material.name!=='Window glass')return;
      glass++;
      assert.ok(o.material.transparent&&o.material.opacity>0&&o.material.opacity<.2,info.id);
      assert.equal(o.material.map,null,info.id);
    });
    if(info.id!=='chan-shun')assert.ok(glass,info.id);
    const [x,z,yaw]=info.spawn,at=[x,z];
    const fly=roomFlight(scene,info,at);
    for(let i=0;i<20;i++)fly(1.65,.07*Math.sin(yaw),0,.07*Math.cos(yaw));
    assert.ok(Math.hypot(at[0]-x,at[1]-z)>1.2,info.id);
    assert.ok(fly(1.65,0,.5,0)>2,info.id);
  }
});
