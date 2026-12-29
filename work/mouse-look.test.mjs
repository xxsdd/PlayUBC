import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mouseLook} from './mouse-look.mjs';

function setup(enabled=true){
  const canvas=new EventTarget(),motion=[];
  const state={playing:true,arena:false,focus:true};
  const doc=canvas.ownerDocument={hasFocus:()=>state.focus,hidden:false};
  const mouse=mouseLook(canvas,{enabled,playing:()=>state.playing,aiming:()=>state.arena,
    turn:(dx,dy)=>motion.push([dx,dy])});
  const event=(type,x=50,y=20,buttons=1,button=0,kind='mouse')=>Object.assign(new Event(type),{
    pointerId:1,pointerType:kind,clientX:x,clientY:y,buttons,button
  });
  const start=(...a)=>mouse.begin(event('pointerdown',...a));
  const move=(...a)=>canvas.dispatchEvent(event('pointermove',...a));
  const end=type=>canvas.dispatchEvent(event(type));
  return {start,move,end,state,doc,motion,mouse};
}

test('campus and drone only turn on deliberate left or right drags',()=>{
  const {start,move,end,motion}=setup();
  move(10,8,0);move(11,4,0);move(30,4,1);
  start();move(58,17);end('pointerup');move(100,11,0);
  start(100,11,2,2);move(92,40,2);move(113,50,0);move(4,9,2);
  assert.deepEqual(motion,[[8,-3],[-8,29]]);
});

test('leaving the canvas, losing focus, or pausing requires a fresh drag',()=>{
  const {start,move,end,state,doc,motion,mouse}=setup();
  for(const type of ['pointerleave','pointercancel','lostpointercapture']){
    start();end(type);move(4,5);
  }
  start();mouse.release();move(8,20);
  start();state.playing=false;move(0,0);state.playing=true;move(7,9);
  start();state.focus=false;move(0,0);state.focus=true;move(10,14);
  start();doc.hidden=true;move(0,0);doc.hidden=false;move(100,2);
  assert.deepEqual(motion,[]);
  start();move(54,35);
  assert.deepEqual(motion,[[4,15]]);
});

test('arena has hover aim without shooting and no jump after returning from another window',()=>{
  const {move,end,state,motion}=setup();
  state.arena=true;
  move(0,0,0);move(9,3,0);end('pointerleave');
  move(820,10,0);move(822,11,0);
  state.arena=false;move(0,0,0);
  assert.deepEqual(motion,[[9,3],[2,1]]);
});

test('touch input and disabled desktop controls never turn the camera',()=>{
  for(const enabled of [true,false]){
    const {start,move,state,motion}=setup(enabled);
    state.arena=true;
    const kind=enabled?'touch':'mouse';
    start(2,3,1,0,kind);move(30,10,1,0,kind);move(50,35,1,0,kind);
    assert.deepEqual(motion,[]);
  }
});

test('entry, keyboard, panel and combat handlers cannot acquire or hide the system pointer',()=>{
  for(const file of ['mouse-look.mjs','game.js','room-input.js','arena-play.js']){
    const source=readFileSync(new URL(file,import.meta.url),'utf8');
    assert.doesNotMatch(source,/requestPointerLock|classList\.(?:remove|toggle)\(['"]pointer['"]/,file);
  }
});
