import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';
import * as T from 'three';

// Exercise the private baker without adding exports to the Studio module.
const source=readFileSync(new URL('./street-furniture.js',import.meta.url),'utf8');
const bundle=buildSync({stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),
  contents:source+'\nexport {bake};'},format:'cjs',platform:'node',bundle:true,write:false,
  target:'es2022',loader:{'.bin':'empty','.jpg':'empty','.png':'empty'}});
const mod={exports:{}};
new Function('module',bundle.outputFiles[0].text)(mod);
const {bake}=mod.exports;

test('rack batches retain every corner, hard edge and paint colour without expanding duplicate vertices',()=>{
  const rack=new T.Group(),bike=new T.Group(),cache=new WeakMap();
  rack.add(bike);
  bike.position.set(.16,.075,.04);bike.rotation.set(.12,.32,-.145,'YXZ');
  const mat=new T.MeshStandardMaterial({color:0x263232});
  const frame=new T.BoxGeometry().toNonIndexed(),wheel=new T.TorusGeometry(.328,.033,6,26);
  const original=frame.attributes.position.array.slice();
  for(const side of [-1,1]){
    const beam=new T.Mesh(frame,mat),tyre=new T.Mesh(wheel,mat);
    beam.scale.set(.1,.23,.51);beam.position.x=.1*side;beam.rotation.z=.42;
    beam.userData.tint=side===1?0x187685:0xba5033;
    tyre.rotation.y=Math.PI/2;tyre.position.set(0,.36,side*.65);
    bike.add(beam,tyre);
  }
  const batch=bake(rack,cache);
  assert.ok(batch.index.array instanceof Uint16Array);
  // Shared corners on a face collapse, but each box corner has three normals.
  assert.equal(batch.attributes.position.count,2*(24+wheel.attributes.position.count));
  const expanded=batch.toNonIndexed().attributes;
  let vertex=0;
  for(const item of bike.children){
    const source=item.geometry;
    const part=(source.index?source.toNonIndexed():source.clone()).applyMatrix4(item.matrixWorld);
    const count=part.attributes.position.count;
    for(const name of ['position','normal']){
      assert.deepEqual(expanded[name].array.subarray(3*vertex,3*(vertex+count)),part.attributes[name].array);
    }
    const color=new T.Color(item.userData.tint??item.material.color),colors=new Float32Array(count*3);
    for(let i=0;i<count;i++)color.toArray(colors,i*3);
    assert.deepEqual(expanded.color.array.subarray(3*vertex,3*(vertex+count)),colors);
    vertex+=count;
  }
  assert.equal(batch.index.count,vertex);
  assert.deepEqual(frame.attributes.position.array,original);
  assert.equal(frame.index,null);
});
