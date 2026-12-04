import test from 'node:test';
import assert from 'node:assert/strict';
import { catmull, beadTargetY, lenAtY, HEAD, EXIT_C1 } from '../js/geometry.js';

test('catmull first control point override', () => {
  const d = catmull([[240, 752], [250, 900], [318, 1000]], EXIT_C1);
  assert.match(d, /^ C 283 807,/);
});
test('catmull segment count', () => {
  assert.equal(catmull([[0, 0], [1, 1], [2, 2], [3, 3]]).match(/C/g).length, 3);
});
test('HEAD ends inside triangle', () => assert.match(HEAD, /L 240 752$/));
test('beadTargetY', () => {
  assert.equal(beadTargetY(0), 102);
  assert.equal(beadTargetY(1000), 102 + 1000 + 144);
});
test('lenAtY monotonic', () => {
  const s = { len: [0, 10, 20, 30], y: [0, 5, 5, 12] };
  assert.equal(lenAtY(s, 5), 10);
  assert.equal(lenAtY(s, 8.5), 25);
  assert.equal(lenAtY(s, 99), 30);
});

import { scaleFor, modeFor, MODE_BREAK } from '../js/geometry.js';
test('scaleFor', () => {
  assert.equal(scaleFor(1170), 1);
  assert.equal(scaleFor(3000), 1.25);
  assert.ok(Math.abs(scaleFor(960) - 960 / 1170) < 1e-9);
});
test('modeFor', () => {
  assert.equal(modeFor(959), 'phone');
  assert.equal(modeFor(MODE_BREAK), 'desktop');
});
