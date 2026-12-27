import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Mesh,PerspectiveCamera,PointLight,Scene,Vector3} from 'three';
import {campusOcclusion} from './campus-occlusion.js';

function ridge(axis='z',sign=-1,notch=false){
  const scene=new Scene(),land=new Mesh(),object=new Mesh(),camera=new PerspectiveCamera();
  scene.add(land,object);
  const h=new Float32Array(31*31);
  land.userData.terrainGrid={nx:31,nz:31,x:-300,z:-300,step:20,h};
  for(let i=0;i<31;i++){
    if(notch&&i===15)continue;
    const j=15+5*sign;
    h[axis==='z'?j*31+i:i*31+j]=16;
  }
  camera.position.y=2;
  const cull=campusOcclusion(scene,camera);
  function hidden(top=10){
    const a=new Vector3(-8,0,-8),b=new Vector3(8,top,8);
    a[axis]=260*sign-10;b[axis]=260*sign+10;
    object.geometry.boundingBox=new Box3(a,b);
    cull.begin();
    const skip=cull.skip(object,{intersectsBox:()=>true});
    assert.equal(object.visible,!skip);
    cull.restore();
    assert.ok(object.visible);
    return skip;
  }
  return {hidden,land,scene,camera,object};
}

test('only a complete opaque ridge can conceal a whole distant building',()=>{
  for(const axis of ['x','z'])for(const sign of [-1,1]){
    const {hidden,land,camera}=ridge(axis,sign);
    assert.ok(hidden());
    assert.ok(!hidden(60));
    assert.ok(!ridge(axis,sign,true).hidden());
    land.visible=false;assert.ok(!hidden());
    land.visible=true;camera.position.y=25;assert.ok(!hidden());
  }
});

test('terrain culling retains active shadow casters',()=>{
  const {hidden,object,scene}=ridge();
  const light=new PointLight();
  light.castShadow=object.castShadow=true;scene.add(light);
  assert.ok(!hidden());
  light.castShadow=false;assert.ok(hidden());
});
