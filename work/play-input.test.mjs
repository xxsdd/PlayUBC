import test from 'node:test';
import assert from 'node:assert/strict';
import {thumbstick,walkAxes} from './play-input.mjs';
import {qualityControl} from './quality.mjs';
import {lightingBudget,observeLightingFrame} from './lighting-budget.js';

test('persistent low frame rates trim only the automatic and eco buffers, with staged recovery',()=>{
  const frames=(n,s)=>{while(n--)observeLightingFrame(s)};
  for(const phone of [true,false]){
    const q=qualityControl({budget:lightingBudget,capable:true,phone});
    const ratio=()=>q.ratio(1,800,400);
    frames(65,1/30);
    assert.equal(q.active,phone?'eco':'balanced');
    frames(45,.05);frames(1,0);frames(40,.05);
    assert.equal(ratio(),1);
    frames(25,.05);
    assert.equal(ratio(),.8);
    frames(730,1/60);
    assert.equal(ratio(),1);
    assert.equal(q.active,phone?'eco':'balanced');
    frames(730,1/60);
    assert.equal(q.active,phone?'eco':'high');
    for(const preset of ['high','balanced']){
      q.select(preset);frames(130,.05);assert.equal(ratio(),1);
    }
  }
});

test('only sustained pressure trims large auto buffers and stable play restores them',()=>{
  const q=qualityControl({budget:lightingBudget,capable:true,query:'auto'});
  const ratio=()=>q.ratio(1,3840,2160),normal=ratio();
  const frames=(count,seconds)=>{for(let i=0;i<count;i++)observeLightingFrame(seconds)};
  frames(10,.3);frames(1,0);frames(12,.3);
  assert.equal(ratio(),normal);
  frames(10,.3);
  assert.equal(q.active,'balanced');
  assert.ok(ratio()<normal);
  assert.equal(q.ratio(1,1366,768),1);
  frames(500,1/60);assert.equal(q.active,'balanced');
  frames(230,1/60);assert.equal(ratio(),normal);
  q.select('high');
  const high=ratio();
  frames(55,.04);
  assert.equal(q.active,'high');
  assert.equal(ratio(),high);
  frames(1,0);
});

test('extra lighting is reserved for manual high and yields under load',()=>{
  const budget={};
  const q=qualityControl({budget,capable:true,query:'auto'});
  assert.equal(q.active,'high');
  assert.equal(q.enhanced,false);
  q.select('high');
  assert.equal(q.enhanced,true);
  budget.economy=true;
  assert.equal(q.explicitHigh,true);
  assert.equal(q.enhanced,false);
  q.select('balanced');
  assert.equal(q.explicitHigh,false);
  assert.equal(q.enhanced,false);
});

test('stick stays with one pointer, has a deadzone and clamps diagonal speed',()=>{
  const s=thumbstick();
  assert.ok(s.begin(4,70,100,50,0));
  assert.equal(s.begin(5,0,0,40,0),false);
  s.move(4,71,99);
  assert.equal(s.amount,0);
  s.move(4,70,75);
  const half=walkAxes(s,0);
  assert.ok(half.forward>0&&half.forward<2.6);
  assert.equal(s.move(5,0,500),false);
  assert.equal(s.end(5),false);
  s.move(4,200,-30);
  assert.ok(Math.abs(Math.hypot(s.dx,s.dy)-1)<1e-6);
  const run=walkAxes(s,0);
  assert.ok(run.forward>0&&run.left<0);
  assert.ok(Math.abs(Math.hypot(run.forward,run.left)-6.8)<1e-6);
  s.end();
  assert.equal(s.active,false);
  assert.equal(s.forward,0);
  assert.equal(s.move(4,70,0),false);
});
test('walking follows the current facing, bike can brake and steer',()=>{
  const s=thumbstick();
  s.begin(0,50,50,36);
  s.move(0,50,8);
  const a=walkAxes(s);
  assert.ok(a.forward>6&&Math.abs(a.left)<.001);
  s.move(0,20,80);
  assert.ok(s.left>0&&s.forward<0);
  s.end(0);
  assert.equal(s.amount,0);
});
test('phone never inherits desktop quality, explicit desktop choices persist',()=>{
  let value;
  const storage={getItem:()=>value,setItem:(_,v)=>value=v};
  const control=(config={})=>qualityControl({storage,capable:true,budget:{},...config});
  const desktop=control();
  assert.equal(desktop.select('ultra'),false);
  for(const mode of ['high','eco','balanced','high']){
    assert.ok(desktop.select(mode));
    assert.equal(control().active,mode);
  }
  const mobile=control({phone:true,light:true});
  assert.equal(mobile.active,'eco');
  assert.equal(mobile.select('balanced'),false);
  assert.equal(control({phone:true}).active,'eco');
  assert.equal(control({query:'ultra'}).active,'ultra');
  assert.equal(control({capable:false}).active,'eco');
  assert.ok(mobile.ratio(3,420,900)<=1);
  assert.ok(mobile.ratio(3,1200,900)<.7);
  assert.equal(control({storage:{getItem(){throw Error()}}}).select('eco'),true);
});

test('large displays bound the scene buffer independently of the HUD and desktop scale',()=>{
  for(const [mode,limit] of [['eco',1650000],['balanced',1920*1080],['auto',2160*1215],['high',2560*1440]]){
    const q=qualityControl({budget:{},query:mode,capable:true});
    for(const [width,height,dpr] of [[3840,1907,1],[1920,1080,2],[5120,2880,1.5]]){
      const ratio=q.ratio(dpr,width,height);
      assert.ok(ratio>0&&ratio<=dpr);
      assert.ok(Math.floor(width*ratio)*Math.floor(height*ratio)<=limit);
    }
    if(mode!=='eco')assert.equal(q.ratio(1,1920,1080),1);
  }
});
