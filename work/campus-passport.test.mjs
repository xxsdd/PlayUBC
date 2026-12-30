import test from 'node:test';
import assert from 'node:assert/strict';
import { placeGroups, progress, rank, stampLook } from './campus-passport.js';

test('placeGroups orders groups deterministically and normalises apostrophes and case', () => {
  const input = [
    'Unknown Engineering Lab',
    'osmow\u2019s shawarma',
    "Triple O\u2019s",
    'THE SHADOW',
    'Tower Beach',
    'ubc exchange',
    'UBC Farm - Farm Centre',
    'Loafe Caf\u00e9'
  ];
  const groups = placeGroups(input);
  assert.deepEqual(
    groups.map(g => g.title),
    ['Icons', 'Gardens and shore', 'Art and curiosities', 'Food and coffee', 'More places']
  );
  assert.deepEqual(groups[0].places, ['ubc exchange']);
  assert.deepEqual(groups[1].places, ['Tower Beach', 'UBC Farm - Farm Centre']);
  assert.deepEqual(groups[2].places, ['THE SHADOW']);
  assert.deepEqual(groups[3].places, ['osmow\u2019s shawarma', "Triple O\u2019s", 'Loafe Caf\u00e9']);
  assert.deepEqual(groups[4].places, ['Unknown Engineering Lab']);

  const flat = groups.flatMap(g => g.places);
  assert.equal(flat.length, input.length);
  assert.deepEqual(placeGroups([]), []);
});

test('progress counts only listed places and tracks milestones', () => {
  const names = Array.from({ length: 85 }, (_, i) => `Place ${i + 1}`);
  assert.deepEqual(progress(names, new Set(['Outside Place'])), { done: 0, total: 85, next: 5 });

  const makeVisited = n => new Set(names.slice(0, n));
  assert.deepEqual(progress(names, makeVisited(4)), { done: 4, total: 85, next: 5 });
  assert.deepEqual(progress(names, makeVisited(5)), { done: 5, total: 85, next: 15 });
  assert.deepEqual(progress(names, makeVisited(15)), { done: 15, total: 85, next: 30 });
  assert.deepEqual(progress(names, makeVisited(30)), { done: 30, total: 85, next: 50 });
  assert.deepEqual(progress(names, makeVisited(50)), { done: 50, total: 85, next: 85 });
  assert.deepEqual(progress(names, makeVisited(84)), { done: 84, total: 85, next: 85 });
  assert.deepEqual(progress(names, makeVisited(85)), { done: 85, total: 85, next: null });

  const shortList = names.slice(0, 12);
  assert.deepEqual(progress(shortList, makeVisited(6)), { done: 6, total: 12, next: 12 });
  assert.deepEqual(progress(shortList, makeVisited(12)), { done: 12, total: 12, next: null });
  assert.deepEqual(progress([], new Set()), { done: 0, total: 0, next: null });
});

test('rank maps thresholds and full completion accurately', () => {
  assert.equal(rank(0, 85), 'Visitor');
  assert.equal(rank(4, 85), 'Visitor');
  assert.equal(rank(5, 85), 'First year');
  assert.equal(rank(14, 85), 'First year');
  assert.equal(rank(15, 85), 'Regular');
  assert.equal(rank(29, 85), 'Regular');
  assert.equal(rank(30, 85), 'Local');
  assert.equal(rank(49, 85), 'Local');
  assert.equal(rank(50, 85), 'Campus guide');
  assert.equal(rank(84, 85), 'Campus guide');
  assert.equal(rank(85, 85), 'Knows every corner');
  assert.equal(rank(10, 10), 'Knows every corner');
  assert.equal(rank(0, 0), 'Visitor');
});

test('stampLook is deterministic and stays within bounds', () => {
  const validInks = new Set(['#8f2f2b', '#1f4d6b', '#2d6148', '#6b4a1f']);
  const shapes = new Set();
  const inks = new Set();
  const sample = [
    'UBC Exchange', 'AMS Student Nest', 'Tower Beach', 'Simon Lee Pond',
    'The Knoll', 'Martha Piper Plaza', 'Tuning Fork', 'Mercante',
    'JJ Bean Coffee Roasters', 'Reconciliation Pole', 'Great Trek Cairn', 'Chatime'
  ];
  for (const name of sample) {
    const a = stampLook(name);
    const b = stampLook(name);
    assert.deepEqual(a, b);
    assert.ok(a.angle >= -14 && a.angle <= 14);
    assert.ok(Number.isInteger(a.shape) && a.shape >= 0 && a.shape <= 3);
    assert.ok(validInks.has(a.ink));
    shapes.add(a.shape);
    inks.add(a.ink);
  }
  assert.ok(shapes.size > 1);
  assert.ok(inks.size > 1);
});
