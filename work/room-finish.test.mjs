import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {roomFinish,roomPacing,bakeIndex,roomTier} from './room-finish.js';

test('room quality honours handset limits, GPU support and user preferences',()=>{
  for(const quality of ['high','ultra','auto',undefined]){
    assert.equal(roomTier(false,{quality},true),2);
    assert.equal(roomTier(true,{quality},true),0);
    assert.equal(roomTier(false,{quality},false),0);
    assert.equal(roomTier(false,{quality,economy:true},true),0);
  }
  assert.equal(roomTier(false,{quality:'balanced'},true),1);
  assert.equal(roomTier(false,{quality:'eco'},true),0);
});

test('room shadow mask is optional, explicitly marked, and local to the model',()=>{
  const g={scenes:[{extras:{playubcFloor:0}}],textures:[{source:0}],
    images:[{name:'Floor visibility',mimeType:'image/jpeg'}]};
  assert.equal(bakeIndex(g),0);
  for(const bad of [-1,undefined,'0',NaN,1,0.5]){
    g.scenes[0].extras.playubcFloor=bad;
    assert.equal(bakeIndex(g),undefined);
  }
  g.scenes[0].extras.playubcFloor=0;
  g.images[0].name='random';
  assert.equal(bakeIndex(g),undefined);
  assert.equal(bakeIndex({}),undefined);
});

test('slow indoor frames step down after sustained pressure, without oscillation',()=>{
  const tick=roomPacing();
  assert.equal(tick(0,2),2);
  assert.equal(tick(3500,2),2);
  for(let i=1;i<=44;i++)tick(3500+i*48,2);
  assert.equal(tick(5700,2),1);
  for(let i=1;i<=180;i++)tick(5700+i*16,2);
  assert.equal(tick(8600,2),1);
  for(let i=1;i<=41;i++)tick(8600+i*53,2);
  assert.equal(tick(10800,2),0);
  assert.equal(tick(10820,1),1);
  assert.equal(roomPacing()(0,2),2);
});

test('high-quality floor reflection follows the camera, reuses idle views and skips ceilings',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.06,320);
  camera.position.set(0,1.63,4);camera.rotation.order='YXZ';
  let mirrors=0,frames=0,draws=0,target;
  const renderer={
    setRenderTarget(value){target=value},getDrawingBufferSize(v){v.set(1920,1080)},
    render(world,eye){
      eye.updateMatrixWorld();
      if(world!==scene){assert.equal(target,null);draws++;return}
      if(eye===camera){frames++;return}
      assert.equal(eye.position.y,-1.63);
      assert.ok(eye.projectionMatrix.elements.every(Number.isFinite));
      mirrors++;
    }
  };
  const info={id:'ikb-chapman',bounds:[-5,-5,5,5]};
  const pass=roomFinish(info,null,2,renderer);
  pass.render(scene,camera);pass.render(scene,camera);
  assert.equal(mirrors,1);
  camera.position.z=3;pass.render(scene,camera);
  camera.rotation.x=1.2;pass.render(scene,camera);
  assert.equal(mirrors,2);
  assert.equal(frames,4);assert.equal(draws,4);
  pass.dispose();
});
