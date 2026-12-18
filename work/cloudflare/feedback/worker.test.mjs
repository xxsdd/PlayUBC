import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const url='https://playubc.com/api/feedback',origin='https://playubc.com';
const allow={limit:async()=>({success:true})};
function fixture(){
  const sent=[];
  const env={MAIL:{send:async msg=>sent.push(msg)},FEEDBACK_TO:'owner@example.org',SENDER_LIMIT:allow,SITE_LIMIT:allow};
  const send=(obj,extra={})=>worker.fetch(new Request(url,{method:'POST',headers:{
    'Content-Type':'application/json',Origin:origin,...extra},body:JSON.stringify(obj)}),env);
  return {env,send,sent};
}
test('private bilingual feedback has a fixed envelope and plain text body',async()=>{
  const {send,sent}=fixture(),message='你好 🚴 Hello\nCc: nobody@example.com\n<script>';
  const result=await send({message});
  assert.equal(result.status,202);
  assert.deepEqual(await result.json(),{ok:true,message:'Feedback sent. Thank you!'});
  assert.equal(sent.length,1);
  assert.equal(sent[0].to,'owner@example.org');
  assert.equal(sent[0].from,'feedback@mail.playubc.com');
  assert.equal(sent[0].html,undefined);
  assert.ok(sent[0].text.endsWith(message));
  assert.equal((await send({message:'🚲'.repeat(1000)})).status,202);
});
test('rejects foreign, oversized, malformed or readdressed messages before sending',async()=>{
  const {env,send,sent}=fixture(),ok={message:'hi'};
  assert.equal((await worker.fetch(new Request(url),env)).status,405);
  assert.equal((await send(ok,{Origin:'https://other.example'})).status,403);
  assert.equal((await send(ok,{'Content-Type':'text/plain'})).status,415);
  for(const bad of [null,{},[],{...ok,to:'x@example.org'},{message:42},{message:'  '},{message:'x'.repeat(1001)},{message:'\u0000'}])
    assert.equal((await send(bad)).status,400);
  assert.equal((await send({message:'x'.repeat(8193)})).status,413);
  assert.equal(sent.length,0);
});
test('rate limits fail closed and provider errors are not leaked',async()=>{
  for(const key of ['SITE_LIMIT','SENDER_LIMIT']){
    const {env,send,sent}=fixture();
    env[key]={limit:async()=>({success:false})};
    const result=await send({message:'hi'});
    assert.equal(result.status,429);assert.equal(result.headers.get('Retry-After'),'60');
    assert.equal(sent.length,0);
  }
  const {env,send}=fixture();
  env.MAIL.send=async()=>{throw Error('private data')};
  const result=await send({message:'hi'});
  assert.equal(result.status,503);assert.doesNotMatch(await result.text(),/private data/);
});
