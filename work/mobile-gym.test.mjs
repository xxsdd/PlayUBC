import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from './scene-loader.js';
import {compactMobileGym} from './mobile-gym.js';

test('mobile gym retains every outdoor face and trims only off-camera runs',async t=>{
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  t.after(()=>{delete globalThis.self;delete globalThis.createImageBitmap});
  const data=readFileSync(new URL('../scenes/rec-north/room.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
  const parts=name=>{
    const result=[];
    scene.traverse(o=>{if(o.material?.name===name)result.push(o)});
    return result;
  };
  const original=parts('Outdoor scenery')[0].geometry;
  const foliage=parts('Outdoor foliage')[0].geometry;
  compactMobileGym(scene);compactMobileGym(scene);
  const chunks=parts('Outdoor scenery');
  assert.equal(chunks.length,5);
  assert.equal(parts('Outdoor foliage')[0].geometry,foliage);
  for(const [name,count] of [['Porcelain',3070],['Canvas rail',2268]]){
    const {geometry:g,material}=parts(name)[0];
    assert.equal(g.index.count,count*3);
    assert.equal(material.side,T.DoubleSide);
    for(const id of g.index.array)assert.ok(id<g.attributes.position.count);
  }
  let offset=0,vertex=0;
  for(const {geometry:g} of chunks){
    assert.ok(g.index.array instanceof Uint16Array);
    for(const key of ['position','color']){
      const attr=g.attributes[key],initial=original.attributes[key];
      assert.equal(attr.array.buffer,initial.array.buffer);
      assert.equal(attr.array.byteOffset-initial.array.byteOffset,vertex*attr.itemSize*attr.array.BYTES_PER_ELEMENT);
    }
    for(const id of g.index.array)assert.equal(vertex+id,original.index.array[offset++]);
    vertex+=g.attributes.position.count;
  }
  assert.equal(offset,original.index.count);
  assert.equal(vertex,original.attributes.position.count);
  const camera=new T.PerspectiveCamera(62,844/390,.1,600);
  const frustum=new T.Frustum(),v=new T.Vector3();
  scene.updateMatrixWorld(true);
  for(const [x,z,h] of [[-11.42,25.1,2.075],[16,9,0],[16,9,Math.PI/2],[16,9,Math.PI],[16,9,-Math.PI/2]]){
    camera.position.set(x,1.67,z);camera.rotation.y=h-Math.PI;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    let drawn=0;
    for(const part of chunks){
      const g=part.geometry;
      part.onBeforeRender(null,scene,camera,g);
      const {start,count}=g.drawRange;
      drawn+=count;
      for(let i=0;i<g.index.count;i++){
        if(i>=start&&i<start+count)continue;
        v.fromBufferAttribute(g.attributes.position,g.index.array[i]).applyMatrix4(part.matrixWorld);
        assert.ok(!frustum.containsPoint(v));
      }
    }
    assert.ok(drawn>0&&drawn<original.index.count);
  }
});
