import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {splitPeople} from './people-bundle.cjs';

const full=readFileSync(new URL('../campus-people.bin',import.meta.url));
const header=b=>JSON.parse(b.subarray(4,b.readUInt32LE()+4));
const meta=header(full);
let detail;
const lite=splitPeople(full,b=>{detail=b;return '/game/aaa.bin'});
const options={top:0xaaff22,trousers:0x224466,hair:0x443322};

test('streamed people keep the original full player, six rigs and exact LOD bytes',()=>{
  const info=header(lite);
  assert.equal(info.detail.length,detail.length);
  assert.ok(gzipSync(lite).length<gzipSync(full).length*.32);
  for(const [look,body] of Object.entries(meta.looks)){
    assert.deepEqual(info.looks[look].joints,body.joints);
    for(const tier of ['lo','hi']){
      const later=tier==='hi'&&look!=='ma';
      const [start,count,tail,size]=body[tier],p=full.readUInt32LE()+4;
      const [a,n,b,m]=later?info.detail.looks[look]:info.looks[look][tier];
      const chunk=later?detail:lite.subarray(lite.readUInt32LE()+4);
      assert.equal(n,count);assert.equal(m,size);
      assert.ok(full.subarray(p+start,p+tail+size*2).equals(chunk.subarray(a,b+m*2)),look+tier);
    }
  }
});

test('upgrades one outfit at a time without replacing the active rig or promoting far LODs',async()=>{
  const people=await import('../campus-people.js?desktop');
  const offline=await import('../campus-people.js?offline');
  offline.installPeople(full);
  people.installPeople(lite,null,null,true);
  const outfits=people.LOOKS.map(name=>people.dressed(name,options));
  const far=people.dressed('fa',{...options,lod:'lo'});
  assert.equal(outfits[0].attributes.position.count,meta.looks.ma.hi[1]);
  assert.equal(outfits[1].attributes.position.count,meta.looks.fa.lo[1]);
  const pending=[];
  people.finishPeople(detail,f=>pending.push(f));
  for(let i=0;i<5;i++){
    assert.equal(pending.length,1);pending.pop()();
  }
  assert.equal(pending.length,0);
  assert.equal(far.attributes.position.count,meta.looks.fa.lo[1]);
  for(const [i,look] of people.LOOKS.entries()){
    const expected=offline.dressed(look,options),actual=outfits[i];
    assert.deepEqual(actual.index.array,expected.index.array);
    for(const k of Object.keys(expected.attributes))
      assert.deepEqual(actual.attributes[k].array,expected.attributes[k].array);
  }
});

test('handset and interrupted download both retain working compact bodies',async()=>{
  for(const stream of [false,true]){
    const p=await import('../campus-people.js?compact='+stream);
    assert.equal(!!p.installPeople(lite,null,null,stream),stream);
    const g=p.dressed('fc',options);
    p.finishPeople(stream?detail.subarray(10):detail,()=>assert.fail('unexpected replacement'));
    assert.equal(g.attributes.position.count,meta.looks.fc.lo[1]);
    assert.equal(p.dressed('ma',options).attributes.position.count,meta.looks.ma.hi[1]);
  }
});
