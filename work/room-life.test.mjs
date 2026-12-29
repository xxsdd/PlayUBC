import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Vector3} from 'three';
import {visitor} from './campus-visitors.js';
import {roomLife} from './room-life.js';

const manifest=id=>JSON.parse(readFileSync(new URL('../scenes/'+id+'/scene.json',import.meta.url)));

test('seated visitors stay anchored in the actual furniture footprints',()=>{
  const ids=['ikb-chapman','fsc-atrium','esc-commons','macleod-hall','cirs-lobby',
    'lsc-concourse','brock-south','asian-library','woodward-library','allard-law',
    'david-lam','koerner-library'];
  assert.equal(roomLife(manifest('moa-hall')),null);
  assert.equal(roomLife({...manifest('ikb-chapman'),solids:[]}),null);
  for(const id of ids){
    const info=manifest(id),life=roomLife(info);
    assert.ok(life.group.children.length>=3&&life.group.children.length<=5,id);
    life.step(1.2);
    life.group.updateMatrixWorld(true);
    for(const person of life.group.children){
      const {x,z}=person.position;
      assert.ok(info.solids.some(([l,b,r,t])=>x>l&&x<r&&z>b&&z<t),id);
      person.computeBoundingBox();
      assert.ok(Math.abs(person.boundingBox.min.y)<.001,id);
      assert.ok(person.boundingBox.max.y>1.28&&person.boundingBox.max.y<1.6,id);
      assert.equal(person.castShadow,false);
    }
    life.dispose();
  }
});

test('hands clear desk edges through typing, reading and a complete sip',()=>{
  const v=new Vector3();
  for(const [id,edges,top,bottom] of [
    ['ikb-chapman',[12.51,11.29,7.86,3.21,1.99],.795,.6945],
    ['fsc-atrium',[10.77,10.77,5.31,1.95,5.31],.795,.6945],
    ['koerner-library',[3,3,-.01],.77,.69]
  ]){
    const life=roomLife(manifest(id));
    let high=0,low=Infinity;
    for(let t=0;t<11;t+=.45){
      life.step(t);life.group.updateMatrixWorld(true);
      life.group.children.forEach((person,index)=>{
        const edge=edges[index],dir=Math.sign(edge-person.position.z);
        const bones=person.skeleton.bones;
        if(bones[12]){
          high=Math.max(high,bones[12].position.y);
          low=Math.min(low,bones[12].position.y);
        }
        const {position,skinIndex}=person.geometry.attributes;
        for(let i=0;i<position.count;i++){
          const k=skinIndex.getX(i);
          if(k===1)continue;
          v.fromBufferAttribute(position,i).applyMatrix4(bones[k].matrixWorld).applyMatrix4(person.matrixWorld);
          const depth=(v.z-edge)*dir;
          if(depth<=0)continue;
          const underside=id==='koerner-library'&&depth>.06?.602:bottom;
          if(v.y<top&&v.y>underside)assert.fail(id+' visitor '+index+' intersects desk');
        }
      });
    }
    if(id==='ikb-chapman')assert.ok(high-low>.13);
    life.dispose();
  }
});

test('room visits release only local bones, preserving shared outdoor resources',()=>{
  const shared=visitor(2,'table').group;
  const life=roomLife(manifest('ikb-chapman')),person=life.group.children[0];
  const parent=new Group();parent.add(life.group);
  assert.equal(person.geometry,shared.geometry);
  assert.equal(person.material,shared.material);
  assert.notEqual(person.skeleton,shared.skeleton);
  let released=0;
  for(const p of life.group.children){
    p.skeleton.computeBoneTexture();
    p.skeleton.boneTexture.addEventListener('dispose',()=>released++);
  }
  const count=life.group.children.length;
  const fail=()=>assert.fail('Shared campus asset disposed');
  for(const asset of [shared.material,shared.geometry])asset.addEventListener('dispose',fail);
  life.dispose();life.dispose();life.step(3);
  for(const asset of [shared.material,shared.geometry])asset.removeEventListener('dispose',fail);
  assert.equal(released,count);
  assert.equal(parent.children.length,0);
  shared.skeleton.dispose();
});
