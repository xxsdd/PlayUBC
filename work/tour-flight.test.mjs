import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {catalog,read} from '../tools/scenes.cjs';
import {roomFlight} from './room-flight.js';
import {tourFlight} from './tour-flight.js';
import {flightVestibule} from './entry-portals.js';
import {doorView} from './door-view.js';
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

test('a transformed instance in a partial final group still stops the drone at the glass',()=>{
  const hall=new T.Group(),at=[0,0];
  // 86 boxes occupy 258 four-triangle packets. Only the last instance
  // crosses this route. Its last two packets are in a separate root.
  const glass=new T.InstancedMesh(new T.BoxGeometry(2,4,.01).toNonIndexed(),new T.MeshBasicMaterial(),86);
  glass.position.set(1,2,1);
  const m=new T.Matrix4();
  for(let i=0;i<85;i++)glass.setMatrixAt(i,m.makeTranslation(10+i,0,0));
  glass.setMatrixAt(85,m.makeTranslation(-1,0,1));
  hall.add(glass);
  const fly=roomFlight(hall,{bounds:[-100,-10,100,10]},at);
  fly(1.65,0,0,1.8);
  assert.equal(at[1],1.8);
  fly(1.65,0,0,.06);
  assert.equal(at[1],1.8);
  fly(1.65,0,0,5);
  assert.equal(at[1],1.8);
  fly(1.65,2,0,2);
  assert.deepEqual(at,[2,3.8]);
});

test('the doorway swaps sides without losing the camera, shadow budget or target',()=>{
  const outside=new T.Scene(),inside=new T.Scene();
  const camera=new T.PerspectiveCamera(64,16/9,.13,200);
  camera.position.set(0,15.7,.5);camera.rotation.y=Math.PI;
  const drone={active:true,height:1.7},actor={p:[0,.5],yaw:0,pitch:0};
  const d={from:[0,0],yaw:0,room:{id:'test',spawn:[0,0,0]}};
  const doors={preview:{d,model:{scene:inside}}};
  let target=null,visits=0;
  const renderer={
    shadowMap:{autoUpdate:true,needsUpdate:false},
    getRenderTarget:()=>target,setRenderTarget:t=>{target=t},
    render(scene,eye){
      assert.equal(scene,inside);
      assert.ok(target?.isWebGLRenderTarget);
      assert.equal(eye.position.y,drone.height);visits++;
    }
  };
  const view=doorView(renderer,outside,()=>14,false);
  view.paint(doors,drone,actor,camera,0);
  assert.ok(outside.children[0].position.z-actor.p[1]>camera.near);
  doors.room={at:[0,1],scene:inside};doors.activeDoor=d;actor.yaw=Math.PI;
  view.paint(doors,drone,actor,camera,100,eye=>{
    assert.equal(eye.position.y,14+drone.height);
    assert.equal(renderer.shadowMap.autoUpdate,false);visits++;
  });
  assert.equal(visits,2);
  assert.equal(camera.position.y,15.7);
  assert.equal(target,null);
  assert.equal(renderer.shadowMap.autoUpdate,true);
  assert.equal(outside.children.length,0);
  assert.equal(inside.children.length,1);
  view.hide();
  assert.equal(inside.children.length,0);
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
    const entrance=flightVestibule(info);
    assert.ok(entrance,info.id);
    scene.add(entrance);
    const fly=roomFlight(scene,info,at);
    for(let i=0;i<20;i++)fly(1.65,.07*Math.sin(yaw),0,.07*Math.cos(yaw));
    assert.ok(Math.hypot(at[0]-x,at[1]-z)>1.2,info.id);
    assert.ok(fly(1.65,0,.5,0)>2,info.id);
  }
});
