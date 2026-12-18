import test from 'node:test';
import assert from 'node:assert/strict';
import {addition,validate} from '../work/pack-schema.mjs';
import {positions} from './positions.mjs';

const cat={id:'nest-ginger',site:'AMS Student Nest',kind:'cat',color:'ginger',offset:[0,0],parts:[],author:'tester'};
const publish=p=>addition([],[{...cat,...p}],'tester');
test('only a bounded pack signed by its PR author can be added',()=>{
  assert.deepEqual(publish({}),cat);
  for(const change of [{author:'other'},{url:'https://example.org'},{kind:'script'},{color:'url(x)'},{id:'<img>'},
    {offset:[30,0]},{parts:[['ball',[0,9,0],[1,1,1],'ginger']]},{parts:Array(17).fill(['box',[0,1,0],[1,1,1],'sage'])}]){
    assert.throws(()=>publish(change));
  }
});
test('preserve credits and previous work, respect the site budget',()=>{
  const cafe={...cat,site:'UBC Life Building',offset:[1,1],kind:'cafe',id:'life-cafe'};
  assert.equal(addition([cat],[cat,cafe],'tester'),cafe);
  assert.throws(()=>addition([cat],[{...cat,author:'test'},cafe],'tester'));
  assert.throws(()=>addition([cat],[cat,cat],'tester'));
  assert.throws(()=>validate([cat,{...cat,id:'same-place'}]));
  assert.throws(()=>validate(Array.from({length:9},(_,i)=>({...cat,id:'cat-'+i,offset:[i*2-8,0]}))));
});
test('Nest cat and sample cafe have reachable camera starts',()=>{
  const [a,b]=positions([cat,{...cat,site:'UBC Life Building',offset:[1,1],kind:'cafe'}]);
  assert.ok(a.from.every(Number.isFinite)&&b.from.every(Number.isFinite));
});
