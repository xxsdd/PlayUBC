import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {recApproach} from './rec-approach.js';

// Plane through the measured local DEM triangle at the sill.
const slope=(x,z)=>.0158*x-.00878*z;

test('Rec North breezeway surfaces follow the grade and leave the whole opening free',()=>{
  const night={value:0};
  const mesh=recApproach(slope,night);
  assert.equal(mesh.material.uniforms.night,night);
  assert.ok(mesh.geometry.index.count/3<=500);
  const ray=new T.Raycaster();
  const look=(x,y,z,dx,dy,dz)=>{
    ray.set(new T.Vector3(x,y,z),new T.Vector3(dx,dy,dz));
    return ray.intersectObject(mesh);
  };
  for(const x of [-1.28,-.55,0,.55,1.28]){
    for(const h of [.18,1.65,2.91,3.1,4.29,5.15]){
      assert.equal(look(x,h,-5,0,0,1).length,0,'blocked entry or transom');
    }
  }
  for(const z of [-5,-3,-2.04])for(const x of [-1.86,-.75,0,.81,4.41]){
    const [floor]=look(x,2,z,0,-1,0);
    assert.ok(floor&&Math.abs(floor.point.y-slope(x,z)-.142)<.001);
  }
  for(const x of [-1.27,0,1.27]){
    const [sill]=look(x,2,-.002,0,-1,0);
    assert.ok(Math.abs(sill.point.y-.014)<.001);
  }
  const [wall]=look(0,2,-5,-1,0,0);
  assert.ok(wall.point.x< -4.8&&wall.point.x> -4.9);
  const [soffit]=look(0,2,-5,0,1,0);
  assert.ok(soffit.point.y>5.2&&soffit.point.y<5.66);
});
