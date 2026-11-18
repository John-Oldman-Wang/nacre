// Scheduling order of the setTimeout family and queueMicrotask.

/** @param {import("../main.js").StepContext} ctx */
export function stepTimers(ctx) {
  const { assert, win } = ctx;
  // ===== Timers =====
  console.log('  --- 定时器 ---');

  // 1. Timers that expire at the same time must run in registration order (the HTML spec requires
  // it, and it is why we manage our own heap)
  /** @type {number[]} */ const order = [];
  for (let i = 1; i <= 5; i++) setTimeout(() => order.push(i), 30);

  // 2. Cancellation
  let wasCancelled = false;
  const toCancel = setTimeout(() => { wasCancelled = true; }, 30);
  clearTimeout(toCancel);
  clearTimeout(toCancel);        // Cancelling twice must not blow up
  clearTimeout(999999);          // An unknown id is silently ignored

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

  // 4b. setInterval with an interval of 0 must also repeat.
  //
  // The engine used to treat "interval greater than 0" as "should it repeat", so setInterval(fn, 0)
  // ran once and stopped, with no error: the "repeat as fast as possible until a condition holds"
  // kind of polling carried over from the Web would silently run only once.
  let zeroCount = 0;
  // In the first callback, register a separate 0-delay timer and record how many times the
  // repeating timer has run when it gets its turn. It must get its turn before the repeating timer
  // is done, which shows that a 0-interval repeat **goes back to the queue every time** instead of
  // firing repeatedly within one wakeup (which would let no other task in).
  let zeroCountWhenOtherRan = -1;
  const zeroRepeater = setInterval(() => {
    zeroCount++;
    if (zeroCount === 1) setTimeout(() => { zeroCountWhenOtherRan = zeroCount; }, 0);
    if (zeroCount >= 5) clearInterval(zeroRepeater);
  }, 0);
  // Omitting the interval equals 0 (undefined, negative numbers and NaN are all normalized to 0);
  // it must repeat too
  let omittedCount = 0;
  const omittedRepeater = setInterval(() => {
    if (++omittedCount >= 3) clearInterval(omittedRepeater);
  });

  // 5. Interleaving of macrotasks and microtasks, the classic case
  /** @type {string[]} */ const interleaved = [];
  setTimeout(() => interleaved.push('宏任务'), 0);
  Promise.resolve().then(() => interleaved.push('微任务'));
  queueMicrotask(() => interleaved.push('queueMicrotask'));
  interleaved.push('同步');

  // 6. Extra arguments are passed through
  /** @type {string | null} */ let passthroughResult = null;
  setTimeout((a, b) => { passthroughResult = a + b; }, 0, '参数', '透传');

  // 7. A non-function argument must throw
  // @ts-expect-error the first argument must be a function
  try { setTimeout(123, 0); console.log('  ✗ 非函数居然通过'); }
  catch (err) { console.log('  ✓ setTimeout 拒绝非函数:', err.constructor.name); }


  // 9. Ordering relative to native events.
  //
  // Timers and native events do both run FIFO on the main queue, but **this cannot be verified with
  // window notifications**: the observer is registered with addObserverForName:object:queue:
  // (mainQueue), so when UIKit posts the notification it first queues the observer block on the
  // main queue, and only when the block runs does postToJS queue a second time; setTimeout(fn, 0)
  // queues only once. When the first of the two hops enters the queue is up to UIKit, so the
  // relative order **is not deterministic**; both orders have been observed.
  //
  // So this only asserts that both arrived. Ordering is guaranteed by "same expiry runs in
  // registration order" above, which is the part our own queue controls.
  /** @type {string[]} */ const mixedOrder = [];
  setTimeout(() => mixedOrder.push('timer'), 0);
  win.addEventListener('becomekey', () => mixedOrder.push('窗口事件'), { once: true });

  // No fixed delay before the summary: the main thread is busy at app launch (first layout, fonts,
  // first frame), and a 0ms timer was measured waiting up to 250ms for its turn. Poll until the
  // conditions are all met, then summarize; that does not depend on absolute time, and is itself a
  // check that "timers really make progress".
  /** @param {number} roundsLeft */
  function summarizeWhenReady(roundsLeft) {
    const allDone = nestCount >= 5 && repeatCount >= 3 && order.length >= 5 &&
                    mixedOrder.length >= 2 && zeroCount >= 5 && omittedCount >= 3 &&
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
    assert('timer 和窗口事件都到了 JS',
           [...mixedOrder].sort().join(','), 'timer,窗口事件');
    console.log('  ✓ 定时器全部跑完（从注册到跑满',
                Date.now() - nestStart, 'ms，含启动时的主线程繁忙）');
  }
  summarizeWhenReady(50);
}
