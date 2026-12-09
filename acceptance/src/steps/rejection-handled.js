// rejectionhandled, following HTML: a promise that was already reported with unhandledrejection
// and gets a handler later is reported again, with rejectionhandled on application. It is a
// PromiseRejectionEvent (promise, reason) and cannot be canceled. It is dispatched in a task queued
// when the handler is added, not on the spot and not in a microtask.
//
// Also checked, from the same part of HTML:
//   - a promise handled before its report gets neither event
//   - a promise handled inside the unhandledrejection listener gets no rejectionhandled
//   - a promise whose handler is added by another promise's unhandledrejection listener, in the same
//     batch of reports, is not reported (HTML skips promises that are handled by the time their
//     turn comes)
//   - rejectionhandled comes once, however many handlers are added after the first
//   - it comes whether or not the unhandledrejection listener called preventDefault()
//   - the reported promises are held weakly: one that is never handled can still be collected
//
// The listeners only recognize the reasons this step rejects with and let everything else through:
// other steps may have rejections at the same time.
//
// Android has a copy of this file without the collection check:
// acceptance-android/src/steps/rejection-handled.js.
import { collectGarbage } from '../support.js';

/**
 * Checks every 20 milliseconds and stops when check() is true or the deadline is reached
 * @param {() => boolean} check
 * @param {number} ms
 */
const waitFor = (check, ms) => new Promise((resolve) => {
  const started = Date.now();
  const poll = () => {
    if (check() || Date.now() - started > ms) { resolve(check()); return; }
    setTimeout(poll, 20);
  };
  poll();
});

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {import('../main.js').StepContext} ctx */
export async function stepRejectionHandled(ctx) {
  const { assert } = ctx;
  console.log('--- rejectionhandled ---');

  const late = new Error('rejection-handled: handled late');
  const early = new Error('rejection-handled: handled before the report');
  const inListener = new Error('rejection-handled: handled in the unhandledrejection listener');
  const trigger = new Error('rejection-handled: its listener handles the sibling');
  const sibling = new Error('rejection-handled: handled by the trigger listener');
  const awaited = new Error('rejection-handled: handled by await');
  const notPrevented = new Error('rejection-handled: default log not prevented');
  const forgotten = new Error('rejection-handled: never handled, then collected');
  /** @type {Set<unknown>} */
  const ours = new Set([late, early, inListener, trigger, sibling, awaited, notPrevented, forgotten]);

  /** @type {PromiseRejectionEvent[]} */
  const unhandled = [];
  /** @type {PromiseRejectionEvent[]} */
  const handled = [];
  /** @type {Promise<never> | null} */
  let siblingPromise = null;
  let forgottenReported = false;
  let forgottenCollected = false;
  /** @param {unknown} reason */
  const unhandledFor = (reason) => unhandled.filter((e) => e.reason === reason).length;
  /** @param {unknown} reason */
  const handledFor = (reason) => handled.filter((e) => e.reason === reason).length;

  /** @param {PromiseRejectionEvent} e */
  const onUnhandled = (e) => {
    if (!ours.has(e.reason)) return;
    // Keep no reference to the event of the one that is to be collected
    if (e.reason === forgotten) { forgottenReported = true; e.preventDefault(); return; }
    unhandled.push(e);
    if (e.reason !== notPrevented) e.preventDefault();
    if (e.reason === inListener && e.promise !== undefined) e.promise.catch(() => {});
    if (e.reason === trigger && siblingPromise !== null) siblingPromise.catch(() => {});
  };
  /** @param {PromiseRejectionEvent} e */
  const onHandled = (e) => {
    if (!ours.has(e.reason)) return;
    handled.push(e);
  };

  application.addEventListener('unhandledrejection', onUnhandled);
  application.addEventListener('rejectionhandled', onHandled);
  try {
    // --- Reported, then handled ---
    const latePromise = Promise.reject(late);
    await waitFor(() => unhandledFor(late) > 0, 3000);
    assert('rejectionhandled：先收到 unhandledrejection', unhandledFor(late), 1);
    latePromise.catch(() => {});
    assert('rejectionhandled：挂处理函数的当下不派发', handledFor(late), 0);
    await Promise.resolve();
    await Promise.resolve();
    assert('rejectionhandled：不在微任务里派发', handledFor(late), 0);
    await waitFor(() => handledFor(late) > 0, 3000);
    const event = handled.find((e) => e.reason === late);
    assert('rejectionhandled：之后派发', event !== undefined, true);
    if (event !== undefined) {
      assert('rejectionhandled 是 PromiseRejectionEvent', event instanceof PromiseRejectionEvent, true);
      assert('rejectionhandled 的 type', event.type, 'rejectionhandled');
      assert('rejectionhandled 的 promise 是那个 Promise', event.promise === latePromise, true);
      assert('rejectionhandled 的 reason 是拒绝的原因', event.reason === late, true);
      assert('rejectionhandled 不可取消', event.cancelable, false);
      assert('rejectionhandled 的 target 是 application', event.target === application, true);
    }
    latePromise.then(undefined, () => {});
    await sleep(300);
    assert('rejectionhandled：再挂处理函数不再派发', handledFor(late), 1);

    // --- Handled with await ---
    const awaitedPromise = Promise.reject(awaited);
    await waitFor(() => unhandledFor(awaited) > 0, 3000);
    (async () => {
      try { await awaitedPromise; } catch { /* handled */ }
    })();
    await waitFor(() => handledFor(awaited) > 0, 3000);
    assert('rejectionhandled：用 await 接住也算', handledFor(awaited), 1);

    // --- The default log was not prevented ---
    const notPreventedPromise = Promise.reject(notPrevented);
    await waitFor(() => unhandledFor(notPrevented) > 0, 3000);
    notPreventedPromise.catch(() => {});
    await waitFor(() => handledFor(notPrevented) > 0, 3000);
    assert('rejectionhandled：unhandledrejection 没调 preventDefault 也派发', handledFor(notPrevented), 1);

    // --- Handled before the report ---
    const earlyPromise = Promise.reject(early);
    await Promise.resolve();
    earlyPromise.catch(() => {});

    // --- Handled in the unhandledrejection listener ---
    Promise.reject(inListener);

    // --- Handled by the listener of another promise rejected in the same turn ---
    Promise.reject(trigger);
    siblingPromise = Promise.reject(sibling);

    await waitFor(() => unhandledFor(inListener) > 0 && unhandledFor(trigger) > 0, 3000);
    await sleep(500);
    assert('上报之前就处理了：不派发 unhandledrejection', unhandledFor(early), 0);
    assert('上报之前就处理了：不派发 rejectionhandled', handledFor(early), 0);
    assert('在 unhandledrejection 的监听器里处理：收到 unhandledrejection', unhandledFor(inListener), 1);
    assert('在 unhandledrejection 的监听器里处理：不派发 rejectionhandled', handledFor(inListener), 0);
    assert('同一批里先上报的那个的监听器处理了它：不派发 unhandledrejection', unhandledFor(sibling), 0);
    assert('同一批里先上报的那个的监听器处理了它：不派发 rejectionhandled', handledFor(sibling), 0);

    // --- Never handled: the runtime does not keep it alive ---
    const registry = new FinalizationRegistry(() => { forgottenCollected = true; });
    (() => {
      const promise = Promise.reject(forgotten);
      registry.register(promise, 0);
    })();
    await waitFor(() => forgottenReported, 3000);
    assert('一直没处理的：收到 unhandledrejection', forgottenReported, true);
    const collected = await collectGarbage();
    if (!collected) {
      console.log('  ! 一直没处理的被回收：这一轮 GC 没跑到，没验证');
    } else {
      await waitFor(() => forgottenCollected, 2000);
      assert('一直没处理的：上报之后运行时不再留着它，会被回收', forgottenCollected, true);
    }
  } finally {
    application.removeEventListener('unhandledrejection', onUnhandled);
    application.removeEventListener('rejectionhandled', onHandled);
  }
}
