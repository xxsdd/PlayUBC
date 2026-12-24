import {test} from 'node:test';
import assert from 'node:assert/strict';
import {footfalls} from './footsteps.js';
import {readFileSync} from 'node:fs';

const {clips}=JSON.parse(readFileSync(new URL('./vehicle-samples.json',import.meta.url)));

for(const [kind,speed,size] of [['walk',2.6,9],['run',6.8,12]]){
  test(kind+' cycles through different shoes and follows the travelled distance',()=>{
    for(const fps of [15,60,120]){
      const gait=footfalls(()=>.5);
      const strikes=[];
      for(let i=0;i<fps*10;i++){
        const cue=gait.step(i/fps,speed/fps,1/fps);
        if(cue)strikes.push(cue);
      }
      assert.ok(Math.abs(strikes.length-(kind==='walk'?20:32))<=1);
      assert.equal(new Set(strikes.slice(0,size).map(s=>s.name)).size,size);
      strikes.forEach(({name,pan},i)=>{
        assert.ok(name.startsWith(kind)&&clips[name]);
        if(i){
          assert.notEqual(name,strikes[i-1].name);
          assert.equal(pan,-strikes[i-1].pan);
        }
      });
    }
  });
}
test('wall, release and repeated taps do not create a stream of extra strikes',()=>{
  const gait=footfalls();
  for(let i=0;i<100;i++)assert.equal(gait.step(i/60,0,1/60),undefined);
  assert.ok(gait.step(2,.26,.1));
  gait.step(2.01,0,.01);
  assert.equal(gait.step(2.05,.26,.10),undefined);
});
test('pace changes select the other recordings on the next landing',()=>{
  const gait=footfalls();
  assert.ok(gait.step(0,.26,.1).name.startsWith('walk'));
  const sounds=[];
  for(let i=1;i<=12;i++){
    const cue=gait.step(i*.05,.34,.05);
    if(cue)sounds.push(cue.name);
  }
  assert.ok(sounds.length>0&&sounds.every(n=>n.startsWith('run')));
});
