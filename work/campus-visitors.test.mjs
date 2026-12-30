import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,Vector3} from 'three';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';
import {visitor,seatedVisitor} from './campus-visitors.js';
import {installPeople,peopleReady,anatomy,bindings,LOOKS,BONES} from './campus-people.js';

test('tools without the figure pack keep the small sculpted people',()=>{
  assert.equal(peopleReady(),false);
  const {group,step}=visitor(2,'table');
  step(0,0,1);
  assert.ok(group.geometry.index.count<1800*3);
  assert.equal(group.geometry.attributes.uv,undefined);
  // A code preview runs on packaged files that may not have the pack yet.
  for(const missing of [undefined,new Uint8Array()])installPeople(missing);
  assert.equal(peopleReady(),false);
  installPeople(readFileSync(new URL('./campus-people.bin',import.meta.url)));
  assert.equal(peopleReady(),true);
});

test('every outfit has clean weights, a full set of joints and an exact rest pose',()=>{
  assert.equal(BONES.length,15);
  for(const look of LOOKS){
    const body=anatomy(look),bind=bindings(look,{thigh:.42,shin:.42,upper:.3,fore:.25});
    assert.ok(body.hip>.8&&body.hip<1.05);
    assert.equal(bind.length,15);
    for(const m of bind)assert.ok(m.elements.every(Number.isFinite)&&m.determinant()>.5);
  }
});

function bounds(m){
  m.updateMatrixWorld(true);
  m.computeBoundingBox();
  return m.boundingBox;
}

test('repeated students reuse the skin, not their pose, and distance costs less',()=>{
  for(let id=0;id<16;id++){
    const a=visitor(id),b=visitor(id+16),far=visitor(id,'far').group;
    assert.equal(a.group.geometry,b.group.geometry);
    assert.equal(a.group.material,far.material);
    assert.notEqual(a.group.skeleton,b.group.skeleton);
    assert.equal(a.group.geometry.groups.length,0);
    assert.ok(far.geometry.index.count*4<a.group.geometry.index.count);
    assert.ok(far.geometry.index.count<2100*3);
    const box=bounds(a.group);
    assert.ok(box.min.z>-.35&&box.max.z<.27,'jacket must stay within the silhouette');
    assert.ok(box.max.y>1.6&&box.max.y<1.84);
    assert.ok(Math.abs(box.min.y)<.013);
  }
});

test('a shoe stays on the ground while the other foot swings',()=>{
  const {group,step}=visitor(4);
  const left=group.skeleton.bones[BONES.indexOf('footr')],right=group.skeleton.bones[BONES.indexOf('footl')];
  for(let i=0;i<32;i++){
    step(1,1,0,.53,Math.PI*i/16);
    assert.ok(Math.abs(bounds(group).min.y)<.013);
    if(i===0)assert.ok(right.position.y>left.position.y+.1);
    if(i===16)assert.ok(left.position.y>right.position.y+.1);
  }
});

test('packed visitor joints keep their poses through nested bus and passenger transforms',()=>{
  const bus=new Group(),{group,step}=visitor(3,'queue');
  bus.add(group);
  group.scale.set(.94,1.07,1);group.position.set(.5,.6,-2);group.rotation.y=.8;
  const {skinIndex,skinWeight,position}=group.geometry.attributes;
  assert.ok(skinIndex.array instanceof Uint8Array && skinWeight.array instanceof Uint8Array);
  const rig=group.skeleton;
  rig.computeBoneTexture();
  for(const t of [0,Math.PI/1.24]){
    bus.position.set(-600+t,85,108);bus.rotation.set(.03,.17*t,0);
    step(t,.6,.1);
    bus.updateMatrixWorld(true);
    const version=rig.boneTexture.version;
    rig.update();
    assert.ok(rig.boneTexture.version>version);
    const used=new Set(),uploaded=new Matrix4(),v=new Vector3();
    for(let i=0;i<position.count;i++){
      const id=skinIndex.getX(i),joint=rig.bones[id];
      const sum=skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i);
      assert.ok(Math.abs(sum-1)<1e-6);
      if(used.has(id))continue;
      used.add(id);
      const expected=v.fromBufferAttribute(position,i).clone().applyMatrix4(rig.boneInverses[id])
        .applyQuaternion(joint.quaternion).add(joint.position).applyMatrix4(group.matrixWorld);
      uploaded.fromArray(rig.boneTexture.image.data,16*id);
      v.applyMatrix4(group.bindMatrix).applyMatrix4(uploaded).applyMatrix4(group.bindMatrixInverse).applyMatrix4(group.matrixWorld);
      assert.ok(v.distanceTo(expected)<1e-6);
    }
    assert.equal(used.size,16);
  }
  rig.dispose();
});

test('static bus riders match the animated seated pose on the same floor',()=>{
  for(let id=0;id<8;id++){
    const {group,step}=visitor(id,'seat');
    step(0,0,1);
    const box=bounds(group),g=seatedVisitor(id).geometry;
    assert.equal(g,seatedVisitor(id+8).geometry);
    assert.deepEqual(Object.keys(g.attributes).sort(),['color','normal','position','surfaceData']);
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.distanceTo(box.min)<1e-6);
    assert.ok(g.boundingBox.max.distanceTo(box.max)<1e-6);
    assert.ok(Math.abs(box.min.y)<1e-6);
    assert.ok(box.max.z<.63&&box.max.z>.55&&box.max.y<1.37);
  }
});

test('coffee and book poses remain grounded throughout the action',()=>{
  const queue=visitor(0,'queue'),book=visitor(1,'read');
  const cup=queue.group.skeleton.bones[15],head=queue.group.skeleton.bones[2];
  const down=cup.position.y;
  queue.step(Math.PI/1.24);
  assert.ok(cup.position.y>down+.29);
  assert.ok(cup.position.distanceTo(head.position)<.23);
  assert.ok(Math.abs(bounds(queue.group).min.y)<.013);
  book.step(3,0,1);
  assert.ok(book.group.skeleton.bones[2].rotation.x>.4);
  assert.ok(Math.abs(bounds(book.group).min.y)<.013);
});

test('players keep the original student until the packaged people files arrive',async()=>{
  // The avatar imports JSON, so it is bundled the way the game is.
  const {outputFiles}=buildSync({bundle:true,write:false,format:'esm',logLevel:'error',stdin:{
    resolveDir:fileURLToPath(new URL('.',import.meta.url)),
    contents:`export {student} from './campus-avatar.js';export {installPeople as install} from './campus-people.js';`}});
  const {student,install}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
  install(undefined);
  for(const cycling of [false,true]){
    const person=student(cycling,3);
    person.step(.4,1,false,.016);person.transfer(1,.5,.4,0);person.equestrian(0,0,0,.5,0);person.motorcycle();
    person.group.updateMatrixWorld(true);
    person.group.traverse(o=>assert.ok(!o.isSkinnedMesh&&o.matrixWorld.elements.every(Number.isFinite)));
  }
  install(readFileSync(new URL('./campus-people.bin',import.meta.url)));
  let skinned=0;student(false,3).group.traverse(o=>{skinned+=o.isSkinnedMesh?1:0});
  assert.equal(skinned,1);
});
