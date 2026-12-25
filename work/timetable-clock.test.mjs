import {test} from 'node:test';
import assert from 'node:assert/strict';
import {serviceEngine,timetableClock} from './campus-shuttle.js';
import {westSchedule} from './campus-timetable.js';

const dates=Object.keys(westSchedule.dates);
function scenario(initial){
  let instant=new Date(initial);
  const clock=timetableClock(dates,null,()=>instant);
  const move=(iso,ms,hidden=false)=>{instant=new Date(iso);clock.tick(ms,hidden)};
  return {clock,move};
}

test('wall time survives a hidden tab, midnight and a delayed frame',()=>{
  const {clock,move}=scenario('2026-12-25T00:59:59.250Z');
  assert.equal(clock.now,18*3600-.75);
  assert.equal(clock.night,false);
  assert.equal(dates[clock.index],'2026-12-24');
  move('2026-12-25T01:00:00Z',80);
  assert.equal(clock.night,true);
  move('2026-12-25T07:00:03Z',110,true);
  assert.equal(dates[clock.index],'2026-12-25');
  assert.equal(clock.now,3);
  move('2026-12-25T13:00:00Z',180);
  assert.equal(clock.night,false);
  assert.equal(clock.now,21600);
});

test('manual timetable controls do not accelerate the sky and 1x resyncs',()=>{
  const {clock,move}=scenario('2026-12-24T19:00:00Z');
  clock.setSpeed(60);
  clock.tick(0);
  move('2026-12-24T19:00:02Z',2000);
  assert.equal(clock.now,12*3600+120);
  assert.equal(clock.date.toISOString(),'2026-12-24T19:00:02.000Z');
  clock.set(clock.index,86400+35);
  assert.equal(clock.night,false);
  assert.equal(clock.now,35);
  assert.equal(dates[clock.index],'2026-12-25');
  clock.setSpeed(0);
  clock.tick(2500);
  move('2026-12-24T19:00:04Z',4000);
  assert.equal(clock.now,35);
  clock.setSpeed(1);
  assert.equal(clock.now,12*3600+4);
  assert.equal(dates[clock.index],'2026-12-24');
});

test('explicit lighting previews are reversible and named camera presets stay fixed',()=>{
  const {clock,move}=scenario('2026-12-25T01:05:00Z');
  assert.equal(clock.night,true);
  clock.switchDay();
  assert.equal(clock.night,false);
  move('2026-12-25T01:05:03Z',3000);
  assert.equal(clock.now,11.5*3600+3);
  clock.switchDay();
  assert.equal(clock.night,true);
  assert.equal(clock.now,18*3600+303);
  for(const [iso,hour] of [['2025-06-15T06:10:00Z',23],['2017-11-27T21:00:00Z',13]]){
    const date=new Date(iso),study=timetableClock(dates,date);
    const start=study.now;
    study.tick(9000);
    study.tick(10000);
    assert.equal(study.date.getTime(),date.getTime());
    assert.equal(study.now,start+1);
    assert.equal(Math.floor(study.now/3600),hour);
  }
});

test('beyond GTFS coverage use matching service weekdays, not a frozen sky',()=>{
  for(const iso of ['2026-04-02T03:14:00Z','2028-03-30T03:14:00Z']){
    const {clock}=scenario(iso);
    const local=new Date(Date.parse(iso)-7*3600000);
    assert.equal(new Date(dates[clock.index]).getUTCDay(),local.getUTCDay());
    assert.ok(clock.index>0&&clock.index<dates.length-1);
    assert.equal(clock.now,20*3600+840);
    assert.equal(clock.date.getTime(),Date.parse(iso));
  }
});

test('68 arrives at the Exchange on its board time, including rollover',()=>{
  const engine=serviceEngine(westSchedule);
  const {clock,move}=scenario('2026-12-24T19:09:52Z');
  engine.load(clock.index);
  const bus=start=>engine.active(clock.now).find(f=>f.trip.route==='68'&&f.trip.out&&f.trip.times[0]===start);
  const atBay=bus(43800);
  assert.equal(atBay.stop.id,'60158');
  assert.equal(atBay.remain,8);
  assert.ok(engine.board['68:1:0'].some(e=>e.time===clock.now+8&&e.trip===atBay.trip));
  move('2026-12-24T19:10:12Z',100);
  assert.equal(bus(43800).stop,null);
  move('2026-12-25T06:59:55Z',200);
  assert.equal(bus(86400).remain,5);
  move('2026-12-25T07:00:04Z',300);
  engine.load(clock.index);
  assert.equal(bus(0).stop,null);
});
