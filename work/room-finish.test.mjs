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

test('crossing the sill skips the floor capture and fades it in after entry',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.06,320);
  let mirrors=0,gloss;
  const renderer={
    setRenderTarget(){},getDrawingBufferSize(v){v.set(1280,720)},
    render(world,eye){
      if(world!==scene)gloss=world.material.uniforms.gloss.value;
      else if(eye!==camera)mirrors++;
    }
  };
  const pass=roomFinish({id:'rec-north',spawn:[1,2,0],bounds:[-5,-5,5,5]},null,2,renderer);
  const at=z=>{
    camera.position.set(1,1.63,z);
    pass.render(scene,camera);
    return gloss;
  };
  assert.equal(at(2),0);assert.equal(at(2.4),0);assert.equal(mirrors,0);
  const partial=at(3);
  assert.ok(partial>0&&partial<at(5));assert.equal(mirrors,2);
  pass.dispose();
});

test('doorway pass reconstructs depth across the tilted near plane and preserves the exterior',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,16/9,.1,320);
  const output=new T.WebGLRenderTarget(896,504),events=[];
  camera.setViewOffset(1600,900,50,25,1440,810);
  const m=camera.projectionMatrix.elements;
  m[2]=.073;m[6]=-.036;m[10]=-1.013;m[14]=-1.5;
  let target;
  const renderer={autoClear:true,setRenderTarget(t){target=t},clearDepth(){events.push('depth')},
    render(o){
      if(o===scene){
        assert.equal(this.autoClear,false);assert.notEqual(target,output);
        events.push('room');return;
      }
      assert.equal(target,output);assert.equal(this.autoClear,true);
      events.push('finish');
      const {pixel,tilt,clip,invScale,principal,gloss,daylightLevel}=o.material.uniforms;
      assert.equal(gloss.value,0);assert.equal(daylightLevel.value,.37);
      assert.equal(pixel.value.x,1/896);assert.equal(pixel.value.y,1/504);
      for(const point of [new T.Vector3(-1,1,-3),new T.Vector3(1.4,-.72,-6)]){
        const ndc=point.clone().applyMatrix4(camera.projectionMatrix);
        const ray=new T.Vector2(ndc.x,ndc.y).add(principal.value).multiply(invScale.value);
        const z=clip.value.x/(clip.value.y+tilt.value.dot(ray)-.5*(ndc.z+1));
        assert.ok(Math.abs(z+point.z)<1e-6);
      }
    }};
  const pass=roomFinish({id:'rec-north',bounds:[-5,-5,5,5]},null,2,renderer);
  pass.render(scene,camera,output,()=>events.push('campus'),.37);
  assert.deepEqual(events,['campus','depth','room','finish']);
  renderer.render=()=>{throw Error('interrupted')};
  assert.throws(()=>pass.render(scene,camera,output,()=>{}),/interrupted/);
  assert.equal(renderer.autoClear,true);
  pass.dispose();output.dispose();
});
