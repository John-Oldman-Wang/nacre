// The parts used by the test server's /pixel and /toasts: parsing the raw output of screencap and
// the toast queue in dumpsys notification.
//
//   cd acceptance && npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseScreencap, parseToastQueue } from '../lib/android-device.mjs';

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

// A piece of `dumpsys notification` with the toast queue: two toasts of the App, one of another
// package
const toastDump = [
  'Current Notification Manager state:',
  '  Toast Queue:',
  '    TextToastRecord{6f1c2a 12345:com.test.test/u0a201 isSystemToast=false token=android.os.BinderProxy@3a9e1 text=Nacre 验收：短 duration=0}',
  '    TextToastRecord{1b2c3d 23456:com.example.other/u0a202 isSystemToast=false token=android.os.BinderProxy@77aa text=other duration=1}',
  '    TextToastRecord{4e5f60 12345:com.test.test/u0a201 isSystemToast=false token=android.os.BinderProxy@3a9e2 text=a duration=b duration=1}',
  '  ',
  '  Notification List:',
].join('\n');

test('the toast queue: only the given package, in queue order, with text and duration', () => {
  assert.deepEqual(parseToastQueue(toastDump, 'com.test.test'), [
    { text: 'Nacre 验收：短', duration: 0 },
    // A text that itself contains " duration=": the last one is the field
    { text: 'a duration=b', duration: 1 },
  ]);
  assert.deepEqual(parseToastQueue(toastDump, 'com.example.other'), [{ text: 'other', duration: 1 }]);
});

test('no toast queue, or none of the package: an empty array', () => {
  assert.deepEqual(parseToastQueue('Current Notification Manager state:\n  Notification List:\n', 'com.test.test'), []);
  assert.deepEqual(parseToastQueue(toastDump, 'com.test.none'), []);
});
