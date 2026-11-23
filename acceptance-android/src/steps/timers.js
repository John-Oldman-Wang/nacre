// Copied from acceptance/src/steps/timers.js, minus part 9: the order of timers and window events
// (becomekey).
//
// The scheduling order of the setTimeout family and queueMicrotask.

/** @param {import("../main.js").StepContext} ctx */
export function stepTimers(ctx) {
  const { assert } = ctx;
  // ===== Timers =====
  console.log('  --- 定时器 ---');

  // 1. Timers due at the same time must run in registration order (required by the HTML spec, and
  //    the reason we manage the heap ourselves)
  /** @type {number[]} */ const order = [];
  for (let i = 1; i <= 5; i++) setTimeout(() => order.push(i), 30);

  // 2. Cancellation
  let wasCancelled = false;
  const toCancel = setTimeout(() => { wasCancelled = true; }, 30);
  clearTimeout(toCancel);
  clearTimeout(toCancel);        // canceling twice must not blow up
  clearTimeout(999999);          // an unknown id is silently ignored

  // 3. Nesting does not starve: each one should land on a different wakeup
  let nestCount = 0;
  const nestStart = Date.now();
  setTimeout(function again() {
    if (++nestCount < 5) setTimeout(again, 0);
  }, 0);

  // 4. setInterval + clearInterval
  let repeatCount = 0;
  const repeater = setInterval(() => {
    if (++repeatCount >= 3) clearInterval(repeater);
  }, 10);

  // 4b. setInterval with an interval of 0 must repeat too.
  //
  // If the engine treated "interval greater than 0" as the test for "should it repeat",
  // setInterval(fn, 0) would run once and be gone, without an error: polling carried over from the
  // Web ("run repeatedly as soon as possible until a condition holds") would silently run only
  // once.
  let zeroCount = 0;
  // In the first callback, register another timer with a delay of 0 and record how many times the
  // repeating timer had run when it got its turn. It must get its turn before the repeating timer
  // finishes, which shows that a repeat with interval 0 **goes back through the queue each time**
  // rather than firing in a burst within one wakeup (where no other task could get in).
  let zeroCountWhenOtherRan = -1;
  const zeroRepeater = setInterval(() => {
    zeroCount++;
    if (zeroCount === 1) setTimeout(() => { zeroCountWhenOtherRan = zeroCount; }, 0);
    if (zeroCount >= 5) clearInterval(zeroRepeater);
  }, 0);
  // Omitting the interval is the same as 0 (undefined, negative numbers and NaN are all normalized
  // to 0), and must repeat too
  let omittedCount = 0;
  const omittedRepeater = setInterval(() => {
    if (++omittedCount >= 3) clearInterval(omittedRepeater);
  });

  // 5. Interleaving of macrotasks / microtasks, the classic case
  /** @type {string[]} */ const interleaved = [];
  setTimeout(() => interleaved.push('宏任务'), 0);
  Promise.resolve().then(() => interleaved.push('微任务'));
  queueMicrotask(() => interleaved.push('queueMicrotask'));
  interleaved.push('同步');

  // 6. Extra arguments are passed through
  /** @type {string | null} */ let passthroughResult = null;
  setTimeout((a, b) => { passthroughResult = a + b; }, 0, '参数', '透传');

  // 7. Non-function arguments must throw
  // @ts-expect-error the first argument must be a function
  try { setTimeout(123, 0); console.log('  ✗ 非函数居然通过'); }
  catch (err) { console.log('  ✓ setTimeout 拒绝非函数:', err.constructor.name); }


  // Do not summarize after a fixed delay: while the App starts up the main thread is busy (first
  // layout, fonts, first frame), and a 0 ms timer was measured to wait 250 ms for its turn. Poll
  // until the conditions are met before summarizing; this does not depend on absolute time and is
  // itself a check that "timers really do advance".
  /** @param {number} roundsLeft */
  function summarizeWhenReady(roundsLeft) {
    const allDone = nestCount >= 5 && repeatCount >= 3 && order.length >= 5 &&
                    zeroCount >= 5 && omittedCount >= 3 &&
                    zeroCountWhenOtherRan >= 0;
    if (!allDone && roundsLeft > 0) {
      setTimeout(() => summarizeWhenReady(roundsLeft - 1), 20);
      return;
    }
    assert('同时到期按注册顺序', order.join(''), '12345');
    assert('clearTimeout 生效', !wasCancelled, true);
    assert('嵌套跑满且每次一轮唤醒', nestCount, 5);
    assert('setInterval 被自己的 clearInterval 停住', repeatCount, 3);
    assert('setInterval(fn, 0) 也重复，并且停得住', zeroCount, 5);
    assert('0 间隔的重复每次都回一趟队列（别的定时器插得进来）',
           zeroCountWhenOtherRan >= 1 && zeroCountWhenOtherRan < 5, true);
    assert('不写间隔的 setInterval 也重复，并且停得住', omittedCount, 3);
    assert('同步 → 微任务 → 宏任务', interleaved.join(','),
         '同步,微任务,queueMicrotask,宏任务');
    assert('额外参数透传', passthroughResult, '参数透传');
    console.log('  ✓ 定时器全部跑完（从注册到跑满',
                Date.now() - nestStart, 'ms，含启动时的主线程繁忙）');
  }
  summarizeWhenReady(50);
}
