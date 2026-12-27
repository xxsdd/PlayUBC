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

test('turning exchanges only the two misplaced clumps and keeps all instance data together',()=>{
  const camera=new PerspectiveCamera(60,1,.13,7500),plants=plantView(camera);
  const mesh=new InstancedMesh(undefined,undefined,600),matrix=mesh.instanceMatrix;
  const tint=new InstancedBufferAttribute(new Float32Array(600*3),3);
  const edge=new InstancedBufferAttribute(new Float32Array(600),1);
  plants.add([mesh],[tint,edge]);
  for(let i=0;i<600;i++){
    const x=i===85?40:i===510?-80:0,z=i<300||i===510?-80:80;
    mesh.setMatrixAt(i,new Matrix4().makeTranslation(x,0,z));
    tint.setXYZ(i,x,i,z);edge.setX(i,i);
  }
  plants.update();
  const data=[matrix,tint,edge];
  for(const attr of data)attr.clearUpdateRanges();
  camera.rotation.y=.37;plants.update();
  mesh.onBeforeRender(null,null,camera);assert.equal(mesh.count,300);
  mesh.onAfterRender();assert.equal(mesh.count,600);
  for(const attr of data){
    assert.deepEqual(attr.updateRanges,[85,510].map(i=>({start:i*attr.itemSize,count:attr.itemSize})));
  }
  for(let i=0;i<600;i++){
    const id=i===85?510:i===510?85:i;
    assert.equal(edge.getX(i),id);assert.equal(tint.getY(i),id);
    assert.equal(tint.getX(i),id===85?40:id===510?-80:0);
    assert.equal(matrix.array[i*16+12],tint.getX(i));assert.equal(matrix.array[i*16+14],tint.getZ(i));
  }
  // A smaller patch can stream in while the batch is still hidden.
  // Retain both dirty spans until the next actual upload.
  mesh.count=100;matrix.needsUpdate=true;plants.update();
  for(const attr of data)assert.deepEqual(attr.updateRanges,[{start:0,count:511*attr.itemSize}]);
});

test('no upload when just the visible count changes',()=>{
  const camera=new PerspectiveCamera(60,1,.13,7500),plants=plantView(camera);
  const mesh=new InstancedMesh(undefined,undefined,2);
  plants.add([mesh]);
  mesh.setMatrixAt(0,new Matrix4().makeTranslation(0,0,-80));
  mesh.setMatrixAt(1,new Matrix4().makeTranslation(40,0,-80));
  plants.update();
  const version=mesh.instanceMatrix.version;
  camera.rotation.y=.37;plants.update();
  mesh.onBeforeRender(null,null,camera);assert.equal(mesh.count,1);mesh.onAfterRender();
  assert.equal(mesh.instanceMatrix.version,version);
});
