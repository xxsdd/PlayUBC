import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Load as an ES module without requiring a repository package.json setting.
const source = await readFile(new URL('./photo-mode.js', import.meta.url), 'utf8');
const {
  photoCrop, fovFromFocal, photoName, photoMode
} = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

test('the module imports without a browser', () => {
  assert.equal(typeof photoMode, 'function');
});

test('full picture preserves dimensions', () => {
  assert.deepEqual(photoCrop(1920, 1080, null), {
    x: 0, y: 0, w: 1920, h: 1080
  });
  assert.deepEqual(photoCrop(375, 812, 0), {
    x: 0, y: 0, w: 375, h: 812
  });
});

test('crops landscape and portrait pictures around the centre', () => {
  assert.deepEqual(photoCrop(1920, 1080, 3 / 2), {
    x: 150, y: 0, w: 1620, h: 1080
  });
  assert.deepEqual(photoCrop(1080, 1920, 4 / 5), {
    x: 0, y: 285, w: 1080, h: 1350
  });
  assert.deepEqual(photoCrop(1200, 800, 1), {
    x: 200, y: 0, w: 800, h: 800
  });
  assert.deepEqual(photoCrop(1600, 1200, 16 / 9), {
    x: 0, y: 150, w: 1600, h: 900
  });
});

test('odd dimensions stay inside the picture with integer coordinates', () => {
  assert.deepEqual(photoCrop(1001, 801, 1), {
    x: 100, y: 0, w: 801, h: 801
  });
  for (const ratio of [3 / 2, 4 / 5, 1, 16 / 9]) {
    const crop = photoCrop(1001, 803, ratio);
    for (const value of Object.values(crop)) {
      assert.ok(Number.isInteger(value));
    }
    assert.ok(crop.x >= 0 && crop.y >= 0);
    assert.ok(crop.x + crop.w <= 1001);
    assert.ok(crop.y + crop.h <= 803);
    assert.ok(Math.abs(crop.x - (1001 - crop.x - crop.w)) <= 1);
    assert.ok(Math.abs(crop.y - (803 - crop.y - crop.h)) <= 1);
    assert.ok(crop.w === 1001 || crop.h === 803);
    assert.ok(
      Math.abs(crop.w - crop.h * ratio) < ratio ||
      Math.abs(crop.h - crop.w / ratio) < 1 / ratio
    );
  }
});

test('empty pictures and invalid ratios are safe', () => {
  assert.deepEqual(photoCrop(0, 800, 1), {
    x: 0, y: 0, w: 0, h: 800
  });
  assert.deepEqual(photoCrop(-1, NaN, 1), {
    x: 0, y: 0, w: 0, h: 0
  });
  for (const ratio of [undefined, NaN, Infinity, -1]) {
    assert.deepEqual(photoCrop(640, 480, ratio), {
      x: 0, y: 0, w: 640, h: 480
    });
  }
});

test('focal length uses the full frame sensor height', () => {
  assert.ok(Math.abs(fovFromFocal(12) - 90) < 1e-12);
  assert.ok(Math.abs(fovFromFocal(24) - 53.13010235415598) < 1e-10);
  const choices = [16, 20, 24, 35, 50, 85];
  for (let i = 1; i < choices.length; i++) {
    assert.ok(fovFromFocal(choices[i]) < fovFromFocal(choices[i - 1]));
  }
});

test('photo names use local calendar fields and padded time', () => {
  assert.equal(
    photoName('UBC Rose Garden', new Date(2026, 11, 30, 15, 4)),
    'playubc-ubc-rose-garden-20261230-1504.jpg'
  );
  assert.equal(
    photoName('Campus', new Date(2026, 0, 2, 0, 5)),
    'playubc-campus-20260102-0005.jpg'
  );
});

test('photo names strip accents and collapse punctuation', () => {
  assert.equal(
    photoName('  Café / École: déjà vu!  ', new Date(2026, 11, 30, 15, 4)),
    'playubc-cafe-ecole-deja-vu-20261230-1504.jpg'
  );
});

test('photo names use a fallback for empty ASCII slugs', () => {
  const date = new Date(2026, 11, 30, 15, 4);
  for (const place of ['', ' ! / ', '校园', null, undefined]) {
    assert.equal(photoName(place, date), 'playubc-campus-20261230-1504.jpg');
  }
});

test('place slugs are limited to 48 characters without trailing hyphens', () => {
  const date = new Date(2026, 11, 30, 15, 4);
  assert.equal(
    photoName('a'.repeat(80), date),
    `playubc-${'a'.repeat(48)}-20261230-1504.jpg`
  );
  assert.equal(
    photoName(`${'a'.repeat(47)} garden`, date),
    `playubc-${'a'.repeat(47)}-20261230-1504.jpg`
  );
});
