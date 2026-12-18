import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assignName,cleanText,roomChat} from './social.mjs';

test('labels are normalized, bounded and disambiguated',()=>{
  assert.equal(assignName(' mAPLe ','id',new Set(['maple'])),'mAPLe#2');
  assert.equal(assignName('🌲'.repeat(16),'id',new Set(['🌲'.repeat(16)])),'🌲'.repeat(14)+'#2');
  assert.equal(cleanText('\u202e\n ',16),'');
  assert.equal(cleanText('测试\n🌿',16),'测试 🌿');
  assert.equal(cleanText('a'.repeat(121),120),'');
});
test('server authors the event, limits repeated messages and only delivers it once',()=>{
  const a={id:'a',pose:{nickname:'海风'}},b={id:'b',pose:{nickname:'Maple'}},c={id:'c'};
  const all=new Map([['a',a],['b',b],['c',c]]);
  const send=(seq,time,text='hello')=>roomChat(all,a,{seq,text,nickname:'fake',id:'fake'},time);
  assert.equal(send(1,1).chatStatus,'sent');
  assert.equal(send(1,1.1).chatStatus,'duplicate');
  assert.equal(send(2,1.2).chatStatus,'slow');
  assert.equal(send(3,2,' ').chatStatus,'invalid');
  assert.equal(c.inbox,undefined);
  assert.deepEqual(roomChat(all,b,undefined,2).messages,[{id:'a',seq:1,nickname:'海风',time:1,text:'hello'}]);
  assert.equal(roomChat(all,b,undefined,3).messages.length,0);
  for(let i=4;i<34;i++)send(i,i);
  assert.equal(b.inbox.length,24);
  assert.equal(roomChat(all,b,undefined,70).messages.length,0);
});
