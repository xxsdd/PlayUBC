import test from 'node:test';
import assert from 'node:assert/strict';
import {visitor,seatedVisitor} from './campus-visitors.js';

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
    assert.ok(far.geometry.index.count<1800*3);
    const box=bounds(a.group);
    assert.ok(box.min.z>-.35&&box.max.z<.22,'jacket must stay within the silhouette');
    assert.ok(box.max.y>1.65&&box.max.y<1.76);
    assert.ok(Math.abs(box.min.y)<1e-6);
  }
});

test('a shoe stays on the ground while the other foot swings',()=>{
  const {group,step}=visitor(4);
  const left=group.skeleton.bones[4],right=group.skeleton.bones[9];
  for(let i=0;i<32;i++){
    step(1,1,0,.53,Math.PI*i/16);
    assert.ok(Math.abs(bounds(group).min.y)<1e-6);
    if(i===0)assert.ok(right.position.y>left.position.y+.1);
    if(i===16)assert.ok(left.position.y>right.position.y+.1);
  }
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
  const cup=queue.group.skeleton.bones[12],head=queue.group.skeleton.bones[1];
  const down=cup.position.y;
  queue.step(Math.PI/1.24);
  assert.ok(cup.position.y>down+.29);
  assert.ok(cup.position.distanceTo(head.position)<.23);
  assert.ok(Math.abs(bounds(queue.group).min.y)<1e-6);
  book.step(3,0,1);
  assert.ok(book.group.skeleton.bones[1].rotation.x>.4);
  assert.ok(Math.abs(bounds(book.group).min.y)<1e-6);
});
