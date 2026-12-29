import test from 'node:test';
import assert from 'node:assert/strict';
import {phoneSurface} from './phone-surface.js';

test('phone rotation and address bar resize share the final framebuffer allocation',()=>{
  let n=0;
  const s=phoneSurface(new EventTarget(),()=>{}),resize=()=>n++;
  for(let ms=0;ms<=600;ms+=30){
    s.request(ms);
    s.flush(ms+16,resize);
  }
  assert.equal(n,0);
  s.flush(721,resize);s.flush(900,resize);
  assert.equal(n,1);
});
test('a lost context drops input and defers buffer updates until restoration',()=>{
  const canvas=new EventTarget(),actions=[];
  const s=phoneSurface(canvas,()=>actions.push('cancel')),resize=()=>actions.push('resize');
  const lost=new Event('webglcontextlost',{cancelable:true});
  canvas.dispatchEvent(lost);
  assert.ok(lost.defaultPrevented&&s.lost);
  s.request(15);s.flush(400,resize);
  assert.deepEqual(actions,['cancel']);
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  assert.ok(!s.lost);
  s.flush(420,resize);s.flush(430,resize);
  assert.deepEqual(actions,['cancel','resize']);
});
