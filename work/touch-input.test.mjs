import test from 'node:test';
import assert from 'node:assert/strict';
import {centreStick,enterLandscape} from './touch-input.mjs';
import {thumbstick} from './play-input.mjs';

test('the visible pad reacts to taps and preserves the owner while aiming',()=>{
  const rect={left:20,top:200,width:120,height:120};
  const stick=thumbstick();
  assert.ok(stick.begin(1,...centreStick(rect,80,213)));
  stick.move(1,80,213);assert.equal(stick.forward,1);
  assert.equal(stick.begin(2,300,100,46),false);
  assert.equal(stick.end(2),false);assert.equal(stick.forward,1);
  stick.end(1);assert.equal(stick.amount,0);
  stick.begin(3,...centreStick(rect,240,110));stick.move(3,240,110);
  assert.equal(stick.amount,0);
  stick.move(3,295,110);assert.ok(Math.abs(stick.left+1)<1e-8);
});
test('portrait entry does not fullscreen or rotate even when locking is supported',async()=>{
  const log=[];
  const doc={defaultView:{innerWidth:390,innerHeight:712},fullscreenEnabled:true,
    documentElement:{requestFullscreen:()=>log.push('fullscreen')}};
  assert.equal(await enterLandscape(doc,{orientation:{lock:()=>log.push('lock')}}),false);
  assert.deepEqual(log,[]);
});
test('join enters fullscreen before requesting landscape and releases the lock on exit',async()=>{
  const log=[];
  let exit;
  const doc={defaultView:{innerWidth:844,innerHeight:390},fullscreenEnabled:true,documentElement:{requestFullscreen(){log.push('fullscreen');doc.fullscreenElement=this}},
    addEventListener(name,fn){assert.equal(name,'fullscreenchange');exit=fn}};
  const orientation={lock:async mode=>log.push(mode),unlock:()=>log.push('unlock')};
  assert.ok(await enterLandscape(doc,{orientation}));
  exit();assert.deepEqual(log,['fullscreen','landscape','unlock']);
});
test('unsupported screens, rejected requests and installed apps can continue',async()=>{
  const doc={fullscreenEnabled:true,documentElement:{requestFullscreen(){throw Error('blocked')}}};
  assert.equal(await enterLandscape(doc,{}),false);
  assert.equal(await enterLandscape(doc,{orientation:{lock:()=>{}}}),false);
  doc.fullscreenEnabled=false;
  assert.equal(await enterLandscape(doc,{orientation:{lock(){throw Error('unsupported')}}}),false);
  assert.equal(await enterLandscape(doc,{orientation:{lock:()=>{}}}),true);
});
