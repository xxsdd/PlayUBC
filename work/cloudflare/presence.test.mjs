import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Presence} from './presence.mjs';

test('a stationary heartbeat sends no changes, including to self',()=>{
  const room=new Presence();
  const a={x:1,nickname:'A'},b={x:2,nickname:'B'};
  room.update('a',a);
  room.update('b',b);
  const cursor=room.version;
  room.update('a',{...a,x:3});
  room.update('b',{...b});
  assert.deepEqual(room.snapshot('a',cursor),{players:{},online:2,delta:true,removed:[]});
  room.update('b',{...b,nickname:'Maple'});
  assert.equal(room.snapshot('a',cursor).players.b.nickname,'Maple');
  room.update('b',null);
  assert.deepEqual(room.snapshot('a',cursor),{players:{},online:1,delta:true,removed:['b']});
});

test('a slow or new connection recovers the entire roster even when larger than the history',()=>{
  const room=new Presence(2);
  for(const id of ['a','b','c','d'])room.update(id,{nickname:id});
  const expected={players:{b:{nickname:'b'},c:{nickname:'c'},d:{nickname:'d'}},online:4};
  assert.deepEqual(room.snapshot('a',0),expected);
  assert.deepEqual(room.snapshot('a'),expected);
  assert.equal(room.snapshot('a',2).delta,true);
});
