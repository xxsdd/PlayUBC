import {test} from 'node:test';
import assert from 'node:assert/strict';
import {transmission} from './vehicle-drive.js';
import {readFileSync} from 'node:fs';

for(const [mode,max,idle] of [['ferrari',43,975],['moto',32,1350]]){
  test(mode+' shifts under load and settles at cruise',()=>{
    const tick=transmission(mode);
    assert.equal(tick(0,0,0,false,false).rpm,idle);
    const gears=[];
    let state;
    for(let i=1;i<=360;i++){
      state=tick(i/60,Math.min(max,max*i/240),1,true,false);
      if(state.shift)gears.push(state.gear);
      assert.ok(Number.isFinite(state.rpm)&&state.rpm>=idle);
    }
    assert.deepEqual(gears,[1,2,3,4]);
    assert.ok(state.load<.4&&state.wind===1);
    assert.equal(tick(6.02,max,0,false,false).pop,mode==='ferrari');
    assert.equal(tick(6.04,max,0,false,false).pop,false);
    assert.ok(tick(6.06,max-1,-1,false,true).skid>0);
    assert.equal(tick(6.08,0,0,false,true,14).hit,14);
    assert.equal(tick(6.12,0,0,false,true,14).hit,0);
    assert.equal(tick(7,0,0,false,true,.8).hit,0);
    const reverse=tick(8,-5,-1,false,false);
    assert.equal(reverse.gear,0);
    assert.equal(reverse.skid,0);
  });
  test(mode+' never upshifts on lift or repeats pops at low speed',()=>{
    const tick=transmission(mode);
    for(let i=1;i<60;i++){
      const state=tick(i/60,max*.35,0,false,false);
      assert.equal(state.shift,0);
    }
    assert.equal(tick(1.1,0,0,false,false).pop,false);
  });
}

test('recorded sample bounds are disjoint and inside the atlas',()=>{
  const marks=JSON.parse(readFileSync(new URL('./vehicle-samples.json',import.meta.url)));
  let last=0;
  for(const [start,n] of Object.values(marks.clips)){
    assert.ok(start>last&&n>0&&start+n<=marks.frames);
    last=start+n;
  }
  for(const prefix of ['car','moto']){
    for(const layer of ['Start','Idle','Low','Mid','High','Top','Shift'])assert.ok(marks.clips[prefix+layer]);
  }
  for(const s of ['air','pop','skid','tap','metal','crash'])assert.ok(marks.clips[s]);
})

test('steady pedal pressure does not cut the engine between ratios',()=>{
  for(const [mode,max] of [['ferrari',43],['moto',32]]){
    for(const fps of [15,30,60,120]){
      const tick=transmission(mode);
      for(let i=0;i<4*fps;i++){
        const t=i/fps;
        const state=tick(t,t*max/4,1,true,false);
        if(t>.6)assert.ok(state.load>.79);
      }
    }
  }
});
