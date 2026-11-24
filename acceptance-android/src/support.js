// Copied from acceptance/src/support.js, keeping only the assertion and counting (assert,
// assertStats), minus the custom event, GC and enumerable property helpers; runCase was added,
// copied from intlRunCase in acceptance/src/steps/intl-number-cases.js.
//
// Support functions shared by the steps.

/** @param {unknown} value */
const show = (value) => {
  try { return String(value); } catch { return '（写不成字符串的值）'; }
};

/** @param {unknown} value */
const kind = (value) => (value === null ? 'null' : typeof value);

// How many assertions this run made in total and how many of them failed. After all steps have run,
// the entry point prints it into the end marker (see main.js), and the runner outside uses that
// line to know "it's done"
let asserted = 0;
let failed = 0;
export const assertStats = () => ({ asserts: asserted, failed });

// Assertions must be able to fail: a "case" that only prints values guarantees nothing.
//
// The comparison is **strict equality**: different types are not equal, and two objects are equal
// only if they are the same object.
// Comparing the two sides as strings would let assert(label, 1, '1') pass, and assert(label, { a: 1
// }, { a: 2 }) too (both sides are '[object Object]').
// To compare contents, say what is compared at the call site: join(',') for arrays, pick fields for
// objects, and write String(x) where a string comparison is intended.
/**
 * @param {string} label
 * @param {unknown} actual
 * @param {unknown} expected
 */
export function assert(label, actual, expected) {
  // NaN equals NaN (=== does not agree); 0 equals -0 (Object.is does not agree)
  const passed = actual === expected ||
                 (typeof actual === 'number' && typeof expected === 'number' &&
                  Number.isNaN(actual) && Number.isNaN(expected));
  asserted++;
  if (passed) {
    console.log('  ✓ ' + label + ' = ' + show(actual));
    return;
  }
  failed++;
  // The two sides print the same but did not pass: "expected 1" alone does not show what is wrong,
  // so spell out the reason
  let why = '';
  if (show(actual) === show(expected)) {
    why = kind(actual) !== kind(expected)
      ? '；写出来一样，类型不同：得到的是 ' + kind(actual) + '，期望的是 ' + kind(expected)
      : '；写出来一样，但不是同一个对象';
  }
  console.log('  ✗ ' + label + ' = ' + show(actual) + '（期望 ' + show(expected) + why + '）');
}

// Runs a function that produces a result and writes the result as a string; if it throws, "抛
// <name>" (throws <name>).
// Copied from intlRunCase with the function body unchanged: the fixed expected values of the Web
// globals step are all written in this format
/**
 * @param {() => unknown} fn
 * @returns {string}
 */
export function runCase(fn) {
  try {
    var r = fn();
    return typeof r === 'string' ? r : JSON.stringify(r);
  } catch (e) {
    return '抛 ' + (e && e.name);
  }
}

// Runs through a custom event on an object using an event name it does not have: it can be
// registered, a self-dispatched event is received, and after removal it is not.
// Unknown event names on native objects are not rejected; they are treated as custom events, as
// with EventTarget in browsers
/**
 * @param {EventTarget} target
 * @param {string} name
 * @returns {string} "收到一次" (received once) when everything is right
 */
export function customEventWorks(target, name) {
  let got = 0;
  const listener = () => { got++; };
  const loose = /** @type {any} */ (target);
  try {
    loose.addEventListener(name, listener);
    loose.dispatchEvent(new Event(name));
    loose.removeEventListener(name, listener);
    loose.dispatchEvent(new Event(name));
  } catch (err) {
    return '抛了：' + (err instanceof Error ? err.message : String(err));
  }
  return got === 1 ? '收到一次' : '收到 ' + got + ' 次';
}
