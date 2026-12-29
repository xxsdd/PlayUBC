import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {projectDaylight} from './room-daylight.js';
import {roomFinish} from './room-finish.js';

function fixture(){
  const scene=new T.Scene();
  const background=scene.background=new T.Color(0xdbeafa);
  const glass=new T.MeshBasicMaterial({name:'lead'});
  const timber=new T.MeshBasicMaterial({name:'wood'});
  const pane=new T.Mesh(new T.BoxGeometry(.04,3,3),glass);
  const desk=new T.Mesh(new T.BoxGeometry(2,.06,1),timber);
  pane.position.set(-3,2,0);desk.position.set(0,.8,0);
  scene.add(pane,desk);
  const initial={},targets=[];
  let current=initial;
  const renderer={shadowMap:{enabled:true},getRenderTarget:()=>current,setRenderTarget(t){current=t},
    getDrawingBufferSize:size=>size.set(800,600),
    render(s,c){
      if(!c.isOrthographicCamera)return;
      assert.equal(renderer.shadowMap.enabled,false);
      assert.equal(s,scene);
      assert.ok(c.projectionMatrix.elements.every(Number.isFinite));
      assert.equal(pane.material.visible,targets.length===0);
      assert.equal(desk.material.visible,targets.length!==0);
      targets.push(current);
    }};
  function restored(){
    assert.equal(scene.background,background);
    assert.equal(renderer.shadowMap.enabled,true);
    assert.equal(pane.material,glass);assert.equal(desk.material,timber);
  }
  return {scene,pane,desk,renderer,initial,restored,targets};
}

test('window projection identifies receivers past the pane and restores camera targets',()=>{
  const {scene,pane,desk,renderer,initial,restored,targets}=fixture();
  const pass=projectDaylight(scene,renderer);
  assert.equal(renderer.getRenderTarget(),initial);restored();
  assert.equal(targets.length,2);
  const {sunProjection,sunDir,sunDepth}=pass.uniforms;
  assert.equal(sunDepth.compareFunction,T.LessEqualCompare);
  for(const p of [pane.position,desk.position]){
    const q=p.clone().applyMatrix4(sunProjection);
    const closer=p.clone().addScaledVector(sunDir,.1).applyMatrix4(sunProjection);
    assert.ok(q.toArray().every(v=>Math.abs(v)<1));
    assert.ok(Math.hypot(q.x-closer.x,q.y-closer.y)<1e-6);
    assert.ok(closer.z<q.z);
  }
  let freed=0;
  for(const t of targets)t.addEventListener('dispose',()=>freed++);
  pass.dispose();
  assert.equal(freed,2);
});

test('sun buffers are built once per high visit and skipped for balanced or windowless rooms',()=>{
  const {scene,pane,renderer,restored,targets}=fixture();
  const info={id:'ikb-chapman',bounds:[-5,-5,5,5]};
  const camera=new T.PerspectiveCamera(60,1,.06,320);
  camera.position.set(0,1.63,4);camera.rotation.order='YXZ';
  for(const tier of [1,2]){
    const pass=roomFinish(info,new T.Texture(),tier,renderer,scene);
    pass.render(scene,camera);pass.render(scene,camera);
    assert.equal(targets.length,tier===2?2:0);
    restored();pass.dispose();
  }
  scene.remove(pane);assert.equal(projectDaylight(scene,renderer),null);
});

test('failed capture cannot leave the campus without shadows or with temporary materials',()=>{
  const {scene,renderer,initial,restored}=fixture();
  renderer.render=()=>{throw Error('unavailable')};
  assert.throws(()=>projectDaylight(scene,renderer),/unavailable/);
  restored();assert.equal(renderer.getRenderTarget(),initial);
});
