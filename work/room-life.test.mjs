import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Vector3} from 'three';
import {visitor} from './campus-visitors.js';
import {installPeople} from './campus-people.js';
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

// Desk edges in the room, followed by the seats with a keyboard. The
// previous tests only used the small, rigid preview model. Exercise the
// weighted vertices of the actual wardrobe after warming that same cache.
test('packed students keep their heads, shoes, sleeves and cups aligned across all study rooms',()=>{
  const plain=visitor(2,'table').group;
  installPeople(readFileSync(new URL('./campus-people.bin',import.meta.url)));
  const v=new Vector3();
  const tables=[
    ['ikb-chapman',.795,[12.51,11.29,7.86,3.21,1.99],[0,1,2,3]],
    ['fsc-atrium',.795,[10.77,10.77,5.31,1.95,5.31],[0,3,4]],
    ['esc-commons',.795,[4.41,3.19,.18,.18],[3]],
    ['macleod-hall',.795,[8.8,7.58,4.07,-7.6],[0,1,2,3]],
    ['cirs-lobby',.795,[3.77,2.55,-1.44],[0]],
    ['lsc-concourse',.795,[-5.39,-5.39,-6.61],[0]],
    ['brock-south',.795,[4.41,3.19,.31],[0,2]],
    ['asian-library',.7715,[1.86,.7,-3.27,-6.17],[0]],
    ['woodward-library',.7715,[2.5,1.34,-2.89,-4.05],[]],
    ['allard-law',.7715,[17.15,13.7,8.9,-7.63],[0]],
    ['david-lam',.7715,[4.655,1.031,4.655],[0]],
    ['koerner-library',.77,[3,3,-.01],[0,1,2]]
  ];
  for(const [id,top,edges,typing] of tables){
    const life=roomLife(manifest(id));
    assert.equal(life.group.children.length,edges.length,id);
    for(const t of [0,.4,1.35,3,5.8,8.9]){
      life.step(t);life.group.updateMatrixWorld(true);
      life.group.children.forEach((person,index)=>{
        const who=id+' seat '+index+' at '+t;
        const [hips,torso,head,,,foot,shoulder,elbow,hand,,,,,,,cup]=person.skeleton.bones;
        assert.notEqual(person.geometry,plain.geometry);
        assert.ok(person.geometry.attributes.uv);
        assert.equal(hips,torso);
        assert.ok(head.position.y>shoulder.position.y+.2&&shoulder.position.y>hips.position.y+.38,who);
        assert.ok(shoulder.position.x>.14&&elbow.position.x>.08,who);
        assert.ok(Math.abs(foot.position.y-.087)<.01,who);
        const sipping=(id==='ikb-chapman'&&index===4)||(id==='esc-commons'&&index===0);
        if(sipping){
          assert.equal(cup,hand,who);
          assert.ok(cup.position.y>=top+.064&&cup.position.y<head.position.y,who);
          if(t===1.35&&id==='ikb-chapman')assert.ok(cup.position.distanceTo(head.position)<.23,who);
        }
        const edge=edges[index],dir=Math.sign(edge-person.position.z),surface=top+(typing.includes(index)?.023:0);
        let sole=Infinity,handGap=Infinity;
        for(let i=0;i<person.geometry.attributes.position.count;i++){
          person.getVertexPosition(i,v).applyMatrix4(person.matrixWorld);
          sole=Math.min(sole,v.y);
          const depth=(v.z-edge)*dir;
          if(depth<0)continue;
          const underside=id==='koerner-library'&&depth>.06?.602:top-.1005;
          if(v.y>underside&&v.y<surface)assert.fail(who+' intersects desk or keys');
          if(v.y>=surface)handGap=Math.min(handGap,v.y-surface);
        }
        assert.ok(Math.abs(sole)<.013,who);
        if(typing.includes(index))assert.ok(handGap<.04,who+' floats above keyboard');
      });
    }
    life.dispose();
  }
  plain.skeleton.dispose();
});
