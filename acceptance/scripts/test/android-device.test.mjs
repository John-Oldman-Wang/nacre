// The part used by the test server's /pixel: parsing the raw output of screencap.
//
//   cd acceptance && npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseScreencap } from '../lib/android-device.mjs';

/** A raw screenshot of w×h, every pixel from color(x, y), with a header of headerWords words */
function shot(w, h, color, headerWords = 4) {
  const header = Buffer.alloc(headerWords * 4);
  header.writeUInt32LE(w, 0);
  header.writeUInt32LE(h, 4);
  header.writeUInt32LE(1, 8);
  const pixels = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) pixels.set(color(x, y), (y * w + x) * 4);
  }
  return Buffer.concat([header, pixels]);
}

test('reads width, height and a pixel with the 16-byte header (Android 9 and later)', () => {
  const s = parseScreencap(shot(3, 2, (x, y) => [x, y, 7, 255]));
  assert.equal(s.width, 3);
  assert.equal(s.height, 2);
  assert.deepEqual(s.pixel(2, 1), [2, 1, 7, 255]);
});

test('also reads the older 12-byte header', () => {
  const s = parseScreencap(shot(2, 2, (x, y) => [10 * x, 10 * y, 0, 255], 3));
  assert.deepEqual(s.pixel(1, 1), [10, 10, 0, 255]);
});

test('throws on a length that does not match the size, or on another pixel format', () => {
  assert.throws(() => parseScreencap(shot(2, 2, () => [0, 0, 0, 0]).subarray(0, 20)), /does not match/);
  const other = shot(1, 1, () => [0, 0, 0, 0]);
  other.writeUInt32LE(4, 8);
  assert.throws(() => parseScreencap(other), /pixel format 4/);
  assert.throws(() => parseScreencap(Buffer.alloc(4)), /too short/);
});

test('a pixel outside the image throws RangeError', () => {
  const s = parseScreencap(shot(2, 2, () => [0, 0, 0, 0]));
  assert.throws(() => s.pixel(2, 0), RangeError);
});
