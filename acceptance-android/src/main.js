// Entry point of the acceptance tests on Android. For now it only tests the Web standards set (the
// built-in scripts in core/builtin shared by both platforms): console, Event / EventTarget,
// DOMException and a few Web event classes, URL / URLSearchParams / Headers, timers and microtasks,
// performance, crypto, TextEncoder / TextDecoder / atob / btoa / structuredClone, fetch / Request /
// Response (including the response.body stream) / Blob / AbortController, Intl.NumberFormat /
// Intl.DateTimeFormat / toLocale*String / String.prototype.normalize.
//
// The steps are copied from acceptance/src/steps/, minus the parts that need application, native
// classes or web pages (WebView); the assertion names and expected values that remain match iOS
// exactly. The first line of each file says what was removed.
//
// The output format is the same as on iOS: one line per assertion ("  ✓ name = value", "  ✗ name =
// …"), and after everything has run one line "[acceptance] done {…}".
//
// Bundling: npm run build  →  build/main.js (iife, classic script)

// —— Top level: imported for side effects, run at the top level of the script ——
import './steps/console-basics.js';

import { assert, assertStats } from './support.js';
import { stepUrl } from './steps/url.js';
import { stepCrypto } from './steps/crypto.js';
import { stepEvents } from './steps/events.js';
import { stepErrors } from './steps/errors.js';
import { stepWebGlobals } from './steps/web-globals.js';
import { stepIntlNumber } from './steps/intl-number.js';
import { stepIntlDate } from './steps/intl-date.js';
import { stepNormalize } from './steps/normalize.js';
import { stepTimers } from './steps/timers.js';
import { stepPerformance } from './steps/performance.js';
import { stepFetch } from './steps/fetch.js';
import { stepFetchStream } from './steps/fetch-stream.js';
import { stepSlice } from './steps/slice.js';
import { stepInheritance } from './steps/inheritance.js';
import { stepSafeArea, watchSafeArea } from './steps/safe-area.js';
import { stepWebSocket } from './steps/websocket.js';
import { stepAppearance } from './steps/appearance.js';
import { stepLayout } from './steps/layout.js';
import { stepScroll } from './steps/scroll.js';
import { stepAnimation } from './steps/animation.js';
import { stepText } from './steps/text.js';
import { stepApp, watchApp } from './steps/app.js';
import { stepImage } from './steps/image.js';

/**
 * Context shared by the steps. This batch only needs the assertion.
 *
 * @typedef {object} StepContext
 * @property {typeof assert} assert Assertion
 */

/** @type {StepContext} */
const ctx = { assert };

// Wrap each step: if a step throws midway, record one failure and keep running the steps after it
/** @param {string} name @param {() => unknown} fn */
const run = (name, fn) => {
  try {
    fn();
  } catch (err) {
    console.log('  ✗ 步骤 ' + name + ' 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
};

// Run the fully synchronous ones first, then the ones with asynchronous parts
run('stepUrl', () => stepUrl(ctx));
run('stepCrypto', () => stepCrypto(ctx));
run('stepEvents', () => stepEvents(ctx));
run('stepErrors', () => stepErrors(ctx));
run('stepWebGlobals', () => stepWebGlobals(ctx));
// The three Intl steps: on iOS they come last because the three comparisons against the web results
// take over ten seconds of the main thread. Only assertions with fixed expected values are left
// here, all synchronous, so they come before the timers step: their native calls are done before
// the timers start measuring time
run('stepIntlNumber', () => stepIntlNumber(ctx));
run('stepIntlDate', () => stepIntlDate(ctx));
run('stepNormalize', () => stepNormalize(ctx));
run('stepTimers', () => stepTimers(ctx));
run('stepPerformance', () => stepPerformance(ctx));
// WebSocket's asynchronous parts each wait on their own (as on iOS, they do not report "done"), at
// most 10 seconds each; the "no new assertion for 5 seconds" before the end marker covers them
run('stepWebSocket', () => stepWebSocket(ctx));

// App layer: the start and resume at launch must be subscribed at the moment of onCreate
try {
  watchApp();
} catch (err) {
  console.log('  ✗ watchApp 中途抛了: ' + (err instanceof Error ? err.message : String(err)));
}

// The safe area must be subscribed at the moment of onCreate (to catch the first dispatch when the
// window is attached), so it goes first
try {
  watchSafeArea();
} catch (err) {
  console.log('  ✗ watchSafeArea 中途抛了: ' + (err instanceof Error ? err.message : String(err)));
}

// The vertical slice waits for two taps and reports "done" itself; the end marker waits for it
/** @type {Promise<unknown>} */
const sliceDone = (async () => {
  try {
    await stepSlice(ctx);
  } catch (err) {
    console.log('  ✗ 步骤 stepSlice 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
  try {
    await stepInheritance(ctx);
  } catch (err) {
    console.log('  ✗ 步骤 stepInheritance 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
  try {
    await stepSafeArea(ctx);
  } catch (err) {
    console.log('  ✗ 步骤 stepSafeArea 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
  try {
    await stepAppearance(ctx);
  } catch (err) {
    console.log('  ✗ 步骤 stepAppearance 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
  try {
    await stepLayout(ctx);
  } catch (err) {
    console.log('  ✗ 步骤 stepLayout 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
  try {
    await stepScroll(ctx);
  } catch (err) {
    console.log('  ✗ 步骤 stepScroll 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
  try {
    await stepAnimation(ctx);
  } catch (err) {
    console.log('  ✗ 步骤 stepAnimation 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
  try {
    await stepText(ctx);
  } catch (err) {
    console.log('  ✗ 步骤 stepText 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
  try {
    await stepImage(ctx);
  } catch (err) {
    console.log('  ✗ 步骤 stepImage 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
})();

// The two network steps do not touch the UI and run in parallel with the chain above; between
// themselves they run one after the other: fetch-stream has assertions that measure timing and
// backpressure, and the fetch step has assertions that measure concurrent timing, so neither lets
// the other's traffic mix in while it runs (on iOS these two steps never run at the same time
// either). The half that uses the local test server needs the runner to start the server and set up
// adb reverse first
/** @type {Promise<unknown>} */
const networkDone = (async () => {
  try {
    await stepFetch(ctx);
  } catch (err) {
    console.log('  ✗ 步骤 stepFetch 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
  try {
    await stepFetchStream(ctx);
  } catch (err) {
    console.log('  ✗ 步骤 stepFetchStream 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
})();

// After everything has run, print one end-marker line; the runner outside waits for it. As on iOS:
// no new assertion for 5 consecutive seconds counts as finished, checked once a second
let seen = assertStats().asserts;
let calm = 0;
const tick = () => {
  const now = assertStats().asserts;
  calm = now === seen ? calm + 1 : 0;
  seen = now;
  if (calm < 5) { setTimeout(tick, 1000); return; }
  console.log('[acceptance] done ' + JSON.stringify(assertStats()));
};
// The App layer leaves the App once (opens a browser), so it runs after the tap and network steps
// have finished
Promise.allSettled([sliceDone, networkDone]).then(async () => {
  try {
    await stepApp(ctx);
  } catch (err) {
    console.log('  ✗ 步骤 stepApp 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
}).then(() => { setTimeout(tick, 1000); });
