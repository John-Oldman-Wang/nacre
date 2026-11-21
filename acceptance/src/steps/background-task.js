// Background tasks: application.runBackgroundTask(work, { name }).
//
// After the App goes to the background, asks the system for extra time (about 30 seconds) to finish
// work. work receives an AbortSignal, which is aborted when the system's time is about to run out,
// and the runtime ends the task right then. Returns work's Promise.
//
// The automated acceptance tests always run in the foreground: "keeps running after going to the
// background" and "signal aborts when time is about to run out" need the App to sit in the
// background for half a minute, so only the foreground shape is checked here.

/** @param {import("../main.js").StepContext} ctx */
export async function stepBackgroundTask(ctx) {
  const { assert } = ctx;
  console.log('--- 后台任务 ---');

  assert('后台任务：runBackgroundTask 是方法', typeof application.runBackgroundTask, 'function');
  assert('后台任务：在前台时 backgroundTimeRemaining 是 Infinity', application.backgroundTimeRemaining, Infinity);

  // ---- work receives the signal, its return value resolves unchanged ----
  /** @type {AbortSignal | null} */
  let seen = null;
  let remainingInside = 0;
  const value = await application.runBackgroundTask(async (signal) => {
    seen = signal;
    remainingInside = application.backgroundTimeRemaining;
    await new Promise((resolve) => setTimeout(resolve, 20));
    return 42;
  }, { name: '验收' });
  assert('后台任务：兑现成 work 的返回值', value, 42);
  const signal = /** @type {AbortSignal | null} */ (seen);
  assert('后台任务：work 拿到一个 AbortSignal', signal instanceof AbortSignal, true);
  assert('后台任务：在前台做完，signal 没有中止', signal !== null && signal.aborted, false);
  assert('后台任务：任务进行中、在前台时剩余时间也是 Infinity', remainingInside, Infinity);

  // ---- work that is not async ----
  assert('后台任务：work 直接返回值也行', await application.runBackgroundTask(() => 7), 7);

  // ---- Failures come through unchanged ----
  const failure = new Error('上传失败');
  let caught = null;
  try {
    await application.runBackgroundTask(async () => { throw failure; });
  } catch (err) {
    caught = err;
  }
  assert('后台任务：work 拒绝，Promise 以同一个错误拒绝', caught === failure, true);

  // work throws synchronously: it does not throw at the call, it becomes a rejection
  const syncFailure = new Error('同步抛');
  let thrownSync = false;
  /** @type {Promise<unknown> | null} */
  let pending = null;
  try {
    pending = application.runBackgroundTask(() => { throw syncFailure; });
  } catch {
    thrownSync = true;
  }
  assert('后台任务：work 同步抛，调用本身不抛', thrownSync, false);
  caught = null;
  try { await pending; } catch (err) { caught = err; }
  assert('后台任务：work 同步抛，Promise 以那个错误拒绝', caught === syncFailure, true);

  // ---- Invalid arguments ----
  /** @param {() => Promise<unknown>} run */
  async function rejection(run) {
    let p;
    try { p = run(); } catch (err) { return '同步抛了 ' + (err instanceof Error ? err.name : String(err)); }
    try { await p; return '兑现了'; } catch (err) { return err instanceof Error ? err.name : String(err); }
  }
  assert('后台任务：work 不是函数，以 TypeError 拒绝',
         await rejection(() => application.runBackgroundTask(/** @type {any} */ ('upload'))), 'TypeError');
  assert('后台任务：不带 work，以 TypeError 拒绝',
         await rejection(() => /** @type {any} */ (application).runBackgroundTask()), 'TypeError');
  assert('后台任务：options 是 null 视为空对象', await application.runBackgroundTask(() => 1, null), 1);
  assert('后台任务：name 不是字符串按 String() 转',
         await application.runBackgroundTask(() => 2, { name: /** @type {any} */ (12) }), 2);

  // ---- Several at once ----
  const both = await Promise.all([
    application.runBackgroundTask(async () => { await new Promise((r) => setTimeout(r, 30)); return 'a'; }),
    application.runBackgroundTask(async () => 'b'),
  ]);
  assert('后台任务：同时开两个，各自兑现', both.join(','), 'a,b');

  console.log('  ! 后台任务：切到后台之后还在跑、快到时间时 signal 中止，要把 App 切到后台等半分钟，未验证');
}
