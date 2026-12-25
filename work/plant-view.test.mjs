import test from 'node:test';
import assert from 'node:assert/strict';
import {InstancedBufferAttribute,InstancedMesh,Matrix4,PerspectiveCamera} from 'three';
import {plantView} from './plant-view.js';

test('cull behind the player, keeping the full grove for auxiliary passes',()=>{
  const camera=new PerspectiveCamera(67,1,.13,7500),plants=plantView(camera);
  const trunks=new InstancedMesh(undefined,undefined,3),leaves=new InstancedMesh(undefined,undefined,3);
  const shift=new InstancedBufferAttribute(new Float32Array(6),2);
  const color=new InstancedBufferAttribute(new Float32Array(9),3);
  plants.add([trunks,leaves],[shift,color],true);
  const plant=(i,z)=>{
    const m=new Matrix4().makeTranslation(0,0,z);
    trunks.setMatrixAt(i,m);leaves.setMatrixAt(i,m);
    shift.setXY(i,1,z);color.setXYZ(i,z,2,3);
  };
  const render=(view,expected)=>{
    for(const mesh of [trunks,leaves]){
      mesh.onBeforeRender(null,null,view);
      assert.equal(mesh.count,expected.length);
      const depths=[];
      for(let i=0;i<mesh.count;i++){
        const z=mesh.instanceMatrix.array[i*16+14];depths.push(z);
        assert.equal(shift.getY(i),z);assert.equal(color.getX(i),z);
      }
      assert.deepEqual(depths.sort((a,b)=>a-b),expected);
      mesh.onAfterRender();
      assert.equal(mesh.count,3);
    }
  };
  plant(0,22);plant(1,-25);plant(2,1);plants.update();
  render(camera,[-25,1]);render(camera.clone(),[-25,1,22]);
  const version=trunks.instanceMatrix.version;
  plants.update();assert.equal(trunks.instanceMatrix.version,version);
  camera.rotation.y=Math.PI;plants.update();render(camera,[1,22]);
  camera.position.z=80;plants.update();render(camera,[]);
  camera.rotation.y=0;plants.update();render(camera,[-25,1,22]);
  // A newly streamed batch can arrive even if the view has not moved.
  plant(0,120);plant(1,100);plant(2,0);trunks.instanceMatrix.needsUpdate=true;
  plants.update();render(camera,[0]);render(camera.clone(),[0,100,120]);
});

test('narrow fields of view retain margin for small camera rotations and reframe after resize',()=>{
  const camera=new PerspectiveCamera(67,.3,.13,7500),plants=plantView(camera);
  const m=new InstancedMesh(undefined,undefined,2);
  plants.add([m]);
  m.setMatrixAt(0,new Matrix4().makeTranslation(55,0,-200));
  m.setMatrixAt(1,new Matrix4().makeTranslation(85,0,-200));
  plants.update();
  camera.rotation.y=-.083;plants.update();
  m.onBeforeRender(null,null,camera);assert.equal(m.count,1);m.onAfterRender();
  camera.aspect=1;camera.updateProjectionMatrix();plants.update();
  m.onBeforeRender(null,null,camera);assert.equal(m.count,2);m.onAfterRender();
});
