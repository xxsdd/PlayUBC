import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campusMusic} from './campus-music.js';

function setup(){
  const sources=[],decodes=[];
  const ctx={
    currentTime:0,
    decodeAudioData(bytes){
      const deferred=Promise.withResolvers();
      decodes.push({id:new Uint8Array(bytes)[0],resolve:()=>deferred.resolve({duration:120.5})});
      return deferred.promise;
    },
    createGain(){
      const gain={events:[],
        setValueAtTime(v,t){this.value=v;this.events.push([v,t])},
        linearRampToValueAtTime(v,t){this.setValueAtTime(v,t)},
        cancelAndHoldAtTime(t){this.events.push(['hold',t])}};
      return {gain,connect(){},disconnect(){}};
    },
    createBufferSource(){
      const s={start(t,offset){this.at=[t,offset]},stop(t){this.end=t},
        connect(level){this.gain=level.gain;return level},disconnect(){}};
      sources.push(s);
      return s;
    }
  };
  const select=campusMusic(ctx,{},name=>Uint8Array.of(name==='day'?1:2).buffer);
  return {select,ctx,sources,decodes};
}

test('one active loop, guard excluded, no repeated decode for the same lighting',async()=>{
  const {decodes,sources,select}=setup();
  const first=select(false);
  for(let i=0;i<50;i++)select(false);
  await Promise.resolve();decodes[0].resolve();await first;
  select(false);
  assert.deepEqual(decodes.map(d=>d.id),[1]);
  assert.equal(sources.length,1);
  const s=sources[0];
  assert.ok(s.loop);
  assert.equal(s.loopEnd-s.loopStart,120);
  assert.deepEqual(s.at,[0,s.loopStart]);
});

test('switching phases waits for decode, then fades for four seconds',async()=>{
  const {decodes,sources,select,ctx}=setup();
  const first=select(true);await Promise.resolve();decodes[0].resolve();await first;
  ctx.currentTime=10;
  const change=select(false);
  assert.equal(sources[0].end,undefined);
  ctx.currentTime=12;await Promise.resolve();decodes[1].resolve();await change;
  assert.deepEqual(decodes.map(d=>d.id),[2,1]);
  assert.deepEqual(sources[0].gain.events.at(-1),[0,16]);
  assert.equal(sources[1].gain.events.at(-1)[1],16);
  assert.ok(sources[0].end>=16);
});

test('clock correction before decode cannot start a stale track',async()=>{
  const {decodes,sources,select}=setup();
  const first=select(true);select(false);
  await Promise.resolve();decodes[0].resolve();await Promise.resolve();await Promise.resolve();
  assert.equal(sources.length,0);
  decodes[1].resolve();await first;
  const change=select(true);select(false);
  await Promise.resolve();decodes[2].resolve();await change;
  assert.equal(sources.length,1);
  assert.equal(sources[0].end,undefined);
});
