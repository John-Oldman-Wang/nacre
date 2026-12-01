// Memory limits: data handed to Java that exceeds what the Java heap can provide (on the Pixel 6 an
// App's Java heap is at most 256 MB, dalvik.vm.heapgrowthlimit) reports an error instead of
// crashing.
//
// Out of memory and text that is too long are always RangeError (the same as V8's own new
// ArrayBuffer(too large) and a TextDecoder result that is too long): thrown by synchronous calls, a
// rejection for Promises. A failed Java array allocation that is not checked for null crashes at
// the next step.
//
// This step takes several hundred MB of memory, so it runs by itself after the steps that do not
// touch the UI.

const MB = 1024 * 1024;

/**
 * What was thrown: "没抛" (not thrown) if nothing was thrown, otherwise "name: message"
 * @param {() => unknown} fn
 */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name + ': ' + err.message : String(err);
  }
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepLimits(ctx) {
  const { assert } = ctx;
  console.log('--- 内存的上限 ---');

  // A single part already exceeds the Java heap
  let big = new Uint8Array(300 * MB);
  const one = thrown(() => new Blob([big]));
  assert('Blob：一段 300 MB 抛 RangeError', one.split(':')[0], 'RangeError');
  assert('Blob：说的是内存不够', one.includes('out of memory'), true);
  // No part exceeds it, but together they do: the Java heap runs out while creating the second part
  let half = new Uint8Array(150 * MB);
  const two = thrown(() => new Blob([half, half]));
  assert('Blob：两段各 150 MB 抛 RangeError', two.split(':')[0], 'RangeError');
  // Handed over, but the heap runs out when Java joins the parts into one (needing two copies of
  // 100 MB): Java's OutOfMemoryError is also reported as RangeError
  let mid = new Uint8Array(100 * MB);
  const joined = thrown(() => new Blob([mid]));
  assert('Blob：一段 100 MB，Java 那边拼的时候不够，也是 RangeError', joined.split(':')[0], 'RangeError');
  big = new Uint8Array(0);
  half = new Uint8Array(0);
  mid = new Uint8Array(0);

  // Other native calls: exceeded while handing the argument to Java (a stored value is encoded as
  // JSON and handed over)
  const key = 'acceptance.limits';
  application.storage.remove(key);
  let text = 'x'.repeat(260 * MB);
  const stored = thrown(() => application.storage.set(key, text));
  assert('存储：写一个 260 MB 的值抛 RangeError', stored.split(':')[0], 'RangeError');
  assert('存储：没写进去', application.storage.has(key), false);
  text = '';

  // Everything works as usual afterwards
  assert('之后建小的 Blob 照常', new Blob(['ok']).size, 2);
  application.storage.set(key, 'ok');
  assert('之后存储照常', application.storage.get(key), 'ok');
  application.storage.remove(key);
}
