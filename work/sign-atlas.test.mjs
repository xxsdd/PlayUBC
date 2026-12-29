import test from 'node:test';
import assert from 'node:assert/strict';
import {signAtlas} from './sign-atlas.js';

test('mobile sign tiles stay inside their own gutters on partial and full rows',()=>{
  for(const n of [1,2,3,4,5,8,9,27,65]){
    const a=signAtlas(n,true),wide=signAtlas(n);
    assert.equal(wide.width,2048);
    assert.equal(wide.height,112*Math.ceil(n/4));
    assert.ok(a.width*a.height<=wide.width*wide.height/4);
    assert.equal(a.width,256*Math.min(n,4));
    const seen=new Set();
    for(let i=0;i<n;i++){
      const {x,y,u,v,U,V}=a.tile(i);
      assert.ok(0<=u&&u<U&&U<=1&&0<=v&&v<V&&V<=1);
      assert.equal(u*a.width,x/2+1.5);
      assert.equal(U*a.width,x/2+254.5);
      assert.ok(Math.abs((1-V)*a.height-y/2-1.5)<1e-8);
      assert.ok(Math.abs((1-v)*a.height-y/2-54.5)<1e-8);
      seen.add(x+','+y);
    }
    assert.equal(seen.size,n);
  }
});
