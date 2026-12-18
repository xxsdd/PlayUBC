import {test} from 'node:test';
import assert from 'node:assert/strict';
import {jumpMotion} from './jump.mjs';

test('jump follows one arc, landing re-enables jumps and reset cancels airtime',()=>{
  const jump=jumpMotion();
  assert.equal(jump.start('bus'),false);
  for(const [mode,half,peak] of [['bike',.24,.283],['walk',.36,.636]]){
    assert.equal(jump.start(mode),true);
    assert.ok(Math.abs(jump.step(half)-peak)<.001);
    assert.equal(jump.start(mode),false);
    assert.equal(jump.step(half),0);
    assert.equal(jump.start(mode),true);
    jump.reset();
    assert.equal(jump.step(.03),0);
  }
});
