// Copied from acceptance/src/steps/performance.js, unchanged.
//
// performance.now(): a high-resolution monotonic clock.

/** @param {import("../main.js").StepContext} ctx */
export function stepPerformance(ctx) {
  const { assert } = ctx;
  // ===== performance =====
  //
  // Date.now() only has millisecond precision and jumps when the user changes the system time. Use
  // this to measure how long a piece of code takes.
  console.log('--- performance ---');

  assert('performance 是 Performance 的实例', performance instanceof Performance, true);
  try {
    // @ts-expect-error the constructor is private
    new Performance();
    console.log('  ✗ Performance 居然能 new');
  } catch (err) {
    console.log('  ✓ Performance 不能 new:', err.message);
  }

  const a = performance.now();
  assert('now() 是数', typeof a, 'number');
  assert('now() 大于 0（零点是运行时启动）', a > 0, true);
  // Getting here from startup should not take more than a minute. If it does, the zero point is
  // wrong (for example, it was taken as boot time)
  assert('now() 是从启动算起的，不是从开机算起的', a < 60000, true);

  // Monotonic: read 1000 times in a row, it must never go backwards
  let prev = a;
  let backwards = 0;
  let fractional = 0;
  for (let i = 0; i < 1000; i++) {
    const t = performance.now();
    if (t < prev) backwards += 1;
    if (t !== Math.floor(t)) fractional += 1;
    prev = t;
  }
  assert('连读 1000 次没有倒退', backwards, 0);
  assert('精度高于毫秒（读数带小数）', fractional > 0, true);
  console.log('  实测：连读 1000 次共 ' + (prev - a).toFixed(3) + ' ms，平均每次 ' +
              ((prev - a) * 1000 / 1000).toFixed(2) + ' µs');

  // timeOrigin + now() should be the current time. The two clocks have different sources, so allow
  // 50 ms
  assert('timeOrigin 是数', typeof performance.timeOrigin, 'number');
  const drift = Math.abs(performance.timeOrigin + performance.now() - Date.now());
  assert('timeOrigin + now() 约等于 Date.now()（差 50 ms 以内）', drift < 50, true);
  assert('toJSON 给出 timeOrigin',
         JSON.stringify(performance) === JSON.stringify({ timeOrigin: performance.timeOrigin }),
         true);
  try {
    // @ts-expect-error read-only
    performance.timeOrigin = 1;
    console.log('  ✗ timeOrigin 居然能写');
  } catch (err) {
    console.log('  ✓ timeOrigin 只读:', err instanceof TypeError);
  }

  // Check against the timers: wait 50 ms, and the measured time must not be less than 50
  const started = performance.now();
  setTimeout(() => {
    const elapsed = performance.now() - started;
    assert('setTimeout(50) 之后量到的时间不少于 50 ms', elapsed >= 50, true);
    console.log('  实测：setTimeout(50) 实际过了 ' + elapsed.toFixed(3) + ' ms');
  }, 50);
}
