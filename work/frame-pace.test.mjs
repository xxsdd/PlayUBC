import test from 'node:test';
import assert from 'node:assert/strict';
import {framePace} from './frame-pace.js';
import {qualityControl} from './quality.mjs';

function clock(phone,option){
  const budget={quality:'auto'},pace=framePace(budget,phone,option);
  let now=0;
  function play(hz,duration=1,cost=4,active=true){
    let frames=0;
    for(let i=0;i<Math.round(hz*duration);i++){
      now+=1000/hz;
      if(pace.due(Math.round(now*10)/10,active)){frames++;pace.finish(cost)}
    }
    return frames;
  }
  return {play,pace,budget};
}

test('pace caps rendered frames, tracks display multiples and honours phone limits',()=>{
  for(const [hz,cap,fps,phone] of [[240,'120',120],[240,'80',80],[240,'60',60],[240,'120',60,true],
    [240,'900',120],[144,undefined,72],[60,undefined,60],[120,'80',60],[90,'120',90]]){
    const {play,budget}=clock(phone,cap);
    assert.equal(play(hz,5),fps*5);
    assert.equal(budget.pressure,0);
  }
});

test('FPS counts finished frames, includes a stall and resets on suspension',()=>{
  const {play,pace}=clock(false,'120');
  play(144,.25);assert.equal(pace.fps,null);
  play(144,1);assert.equal(pace.fps,72);
  assert.equal(pace.target,120);
  const counter=framePace({quality:'auto'});
  for(const t of [0,10,20,30,40,500]){
    assert.ok(counter.due(t,true));counter.finish(1);
  }
  assert.equal(counter.fps,10);
  counter.due(520,false);counter.finish(1,true);
  assert.equal(counter.fps,null);
  for(let t=5000;t<=5520;t+=20){counter.due(t,true);counter.finish(2)}
  assert.equal(counter.fps,50);
});

test('a single hitch, hidden tab and return from the map do not cause catch-up or quality loss',()=>{
  const {play,budget,pace}=clock();
  play(240,1);play(5,.2,200);play(240,1);
  assert.equal(budget.pressure,0);
  play(20,3,30,false);
  play(1,1,2,false);
  assert.equal(play(240,1),120);
  assert.equal(pace.target,120);
});

test('room visits isolate outdoor pressure without overriding frame limits',()=>{
  for(const [phone,opt,limit] of [[false,undefined,120],[false,'80',80],[true,undefined,60]]){
    const budget={quality:'high'},pace=framePace(budget,phone,opt);
    budget.pressure=2;
    assert.equal(pace.target,60);
    for(let i=1;i<=120;i++){
      if(pace.due(i*50,true,true))pace.finish(25);
      assert.equal(pace.target,limit);
    }
    assert.equal(budget.pressure,2);
    assert.equal(pace.due(6004,true,false),false);
    assert.equal(pace.target,60);
    assert.equal(pace.due(6017,true,false),true);
  }
});

test('sustained misses step down gradually and require sustained headroom to recover',()=>{
  const {play,budget,pace}=clock();
  play(240,.2);play(60,1.6);
  assert.equal(pace.target,80);
  play(30,1.7);
  assert.equal(pace.target,60);
  play(240,10);
  assert.equal(budget.pressure,2);
  play(240,6);
  assert.equal(pace.target,80);
  play(240,14);
  assert.equal(pace.target,120);
});

test('a proven fast desktop recovers from a short dip in stages but backs off on a relapse',()=>{
  const {play,pace}=clock();
  play(240,5);
  play(30,3.4,24);
  assert.equal(pace.target,60);
  play(240,2);
  assert.equal(pace.target,60);
  play(240,3);
  assert.equal(pace.target,80);
  play(240,3.3);
  assert.equal(pace.target,120);
  play(30,3.4,24);
  play(240,6);
  assert.equal(pace.target,60);
  play(240,9);
  assert.equal(pace.target,80);
});

test('leaving gameplay cancels the quick retry and no retry ignores slow CPU work',()=>{
  for(const inactive of [false,true]){
    const {play,pace}=clock(false,'80');
    play(240,5);
    play(30,3.4,24);
    if(inactive)play(240,1,2,false);
    play(240,7,inactive?4:12);
    assert.equal(pace.target,60);
  }
});

test('only adaptive modes reduce render pixels, and an explicit selection resets pressure',()=>{
  for(const query of ['auto','eco','balanced','high','ultra']){
    const budget={},q=qualityControl({query,budget,capable:true});
    const ratio=()=>q.ratio(2,2560,1440),full=ratio();
    const pace=framePace(budget,false,'80');
    budget.pressure=2;
    assert.equal(ratio()<full,query==='auto'||query==='eco');
    assert.equal(pace.target,60);
    q.select('balanced');
    assert.equal(pace.target,80);
  }
});
