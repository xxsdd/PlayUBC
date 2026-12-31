import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSE, formatTime, bearing, trialState, loadBest } from './bike-trial.js';

const course = {
  start: { p: [0, 0] },
  gates: [
    { p: [10, 0], r: 1 },
    { p: [20, 0], r: 1 }
  ]
};

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} != ${expected}`);
}

test('formats elapsed time in truncated tenths', () => {
  assert.equal(formatTime(127499), '2:07.4');
  assert.equal(formatTime(9000), '0:09.0');
  assert.equal(formatTime(59999), '0:59.9');
  assert.equal(formatTime(60000), '1:00.0');
  assert.equal(formatTime(3600000), '60:00.0');
  for (const value of [-10, NaN, Infinity, undefined]) {
    assert.equal(formatTime(value), '0:00.0');
  }
});

test('bearing follows the specified heading and left-positive convention', () => {
  near(bearing([0, 0], 0, [0, 1]), 0);
  near(bearing([0, 0], 0, [1, 0]), Math.PI / 2);
  near(bearing([0, 0], 0, [-1, 0]), -Math.PI / 2);
  near(bearing([0, 0], 0, [0, -1]), Math.PI);
  near(bearing([0, 0], Math.PI, [0, 1]), Math.PI);
  near(bearing([4, 5], Math.PI / 2, [6, 5]), 0);
  near(bearing([0, 0], Math.PI * 8, [1, 0]), Math.PI / 2);
  near(bearing([3, 4], 1, [3, 4]), 0);
});

test('bearing stays in (-PI, PI] across wrapped headings', () => {
  for (let yaw = -20; yaw <= 20; yaw += 0.25) {
    const angle = bearing([2, 3], yaw, [-5, 8]);
    assert.ok(angle > -Math.PI && angle <= Math.PI);
  }
});

test('countdown starts riding at its exact deadline, even after a late frame', () => {
  const state = trialState(course);
  state.start(100);
  assert.equal(state.phase, 'countdown');
  assert.equal(state.elapsed(3000), 0);
  assert.equal(state.step(3099, [0, 0]), null);
  assert.equal(state.step(3600, [0, 0]), 'go');
  assert.equal(state.phase, 'riding');
  assert.equal(state.elapsed(3600), 500);
  assert.equal(state.step(3700, [0, 0]), null);
});

test('swept movement catches gates and freezes the finished total', () => {
  const state = trialState(course);
  state.start(0);
  state.step(0, [0, 0]);
  assert.equal(state.step(3000, [0, 0]), 'go');
  assert.equal(state.step(3500, [15, 0]), 'gate');
  assert.equal(state.gate, 1);
  assert.deepEqual(state.splits, [500]);
  assert.equal(state.step(4500, [25, 0]), 'finish');
  assert.equal(state.phase, 'done');
  assert.deepEqual(state.splits, [500, 1500]);
  assert.equal(state.elapsed(100000), 1500);
  assert.equal(state.step(100000, [1000, 0]), null);
  assert.equal(state.elapsed(100001), 1500);
});

test('a step checks only the current gate', () => {
  const state = trialState(course);
  state.start(0);
  state.step(3000, [0, 0]);
  assert.equal(state.step(3100, [25, 0]), 'gate');
  assert.equal(state.gate, 1);
  assert.equal(state.step(3200, [25, 0]), null);
  assert.equal(state.step(3300, [19, 0]), 'finish');
});

test('gate radius is strict and handles stationary samples', () => {
  const state = trialState({ gates: [{ p: [5, 1], r: 1 }] });
  state.start(0);
  assert.equal(state.step(3000, [0, 0]), 'go');
  assert.equal(state.step(3100, [10, 0]), null);
  assert.equal(state.step(3200, [0, 0.2]), 'finish');

  state.start(4000);
  state.step(4000, [5, 1]);
  assert.equal(state.step(7000, [5, 1]), 'finish');
  assert.deepEqual(state.splits, [0]);
});

test('movement over 30 metres voids a ride, including during countdown', () => {
  const state = trialState({ gates: [{ p: [100, 0], r: 1 }] });
  state.start(0);
  state.step(0, [0, 0]);
  assert.equal(state.step(3000, [30, 0]), 'go');
  assert.equal(state.step(3100, [60.01, 0]), 'void');
  assert.equal(state.phase, 'idle');
  assert.deepEqual(state.splits, []);
  assert.equal(state.elapsed(5000), 0);

  state.start(6000);
  state.step(6000, [0, 0]);
  assert.equal(state.step(6100, [31, 0]), 'void');
});

test('cancel and restart clear splits and the previous position', () => {
  const state = trialState(course);
  state.start(0);
  state.step(3000, [0, 0]);
  state.step(3100, [15, 0]);
  assert.deepEqual(state.splits, [100]);

  state.start(5000);
  assert.deepEqual(state.splits, []);
  assert.equal(state.gate, 0);
  assert.equal(state.step(5000, [500, 500]), null);
  state.cancel();
  assert.equal(state.phase, 'idle');
  assert.equal(state.elapsed(9000), 0);
  assert.equal(state.step(9000, [0, 0]), null);
});

test('invalid samples void active rides and backward clocks do not reverse time', () => {
  const state = trialState(course);
  state.start(0);
  state.step(3500, [0, 0]);
  assert.equal(state.elapsed(3400), 500);
  assert.equal(state.step(3400, [15, 0]), 'gate');
  assert.deepEqual(state.splits, [500]);
  assert.equal(state.step(NaN, [15, 0]), 'void');

  state.start(0);
  assert.equal(state.step(0, [Infinity, 0]), 'void');
  state.start(NaN);
  assert.equal(state.phase, 'idle');
});

const record = {
  total: 4000,
  splits: [1000, 2000, 3000, 4000],
  date: '2026-12-30T12:00:00.000Z'
};

test('loads validated bare records and course-keyed storage', () => {
  assert.deepEqual(loadBest(JSON.stringify(record)), record);
  assert.deepEqual(loadBest(JSON.stringify({ [COURSE.id]: record })), record);
  const loaded = loadBest(JSON.stringify(record));
  loaded.splits[0] = 0;
  assert.equal(record.splits[0], 1000);
});

test('rejects corrupt storage and malformed records', () => {
  for (const text of [null, undefined, '', '{', 'null', '[]', '{}', '42']) {
    assert.equal(loadBest(text), null);
  }
  const malformed = [
    { ...record, total: -1 },
    { ...record, total: Infinity },
    { ...record, total: '4000' },
    { ...record, total: 4001 },
    { ...record, splits: [1000, 2000, 4000] },
    { ...record, splits: [1000, 2000, 3000, 4000, 4000] },
    { ...record, splits: [-1, 2000, 3000, 4000] },
    { ...record, splits: [1000, 900, 3000, 4000] },
    { ...record, splits: [1000, NaN, 3000, 4000] },
    { ...record, splits: [1000, '2000', 3000, 4000] },
    { ...record, splits: [1000, 2000, 5000, 4000] },
    { ...record, date: 'invalid' },
    { ...record, date: null },
    { total: 4000, splits: record.splits }
  ];
  for (const value of malformed) {
    assert.equal(loadBest(JSON.stringify({ [COURSE.id]: value })), null);
  }
});
