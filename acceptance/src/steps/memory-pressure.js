// Memory warnings: when the system reports low memory, JS's memorywarning listeners run first, then
// the runtime has V8 collect once: objects the listeners just released are collected this time.
//
// The system memory warning is sent by the example native module (on the native side it posts the
// same notification as the simulator menu's Simulate Memory Warning), so the automated acceptance
// run needs nobody to click anything.
//
// Three things to watch:
//   - The event arrives as usual: once, target is application, not cancelable
//   - An object held only by a cache in the listener is collected after the warning. No allocation
//     pressure is created meanwhile, so the collection can only come from the memory warning
//   - Order: when the listener runs the object is still there (V8 collects after the listeners)
//
// Collection is observed with FinalizationRegistry, not WeakRef: deref() keeps the target alive
// until the end of the current task (see collectGarbage in support.js). Cleanup callbacks are tasks
// in the platform queue, carried only by a turn in which a native event comes in, so while waiting,
// local storage is written every 50 milliseconds

/** @param {import("../main.js").StepContext} ctx */
export function stepMemoryPressure(ctx) {
  const { assert } = ctx;
  const example = application.nativeModules.get('example');
  if (example === null) {
    assert('内存警告：示例模块在', false, true);
    return Promise.resolve();
  }

  let collected = false;
  const registry = new FinalizationRegistry(() => { collected = true; });
  /** @type {object[]} */
  const cache = [];
  (() => {
    const cached = { payload: new Array(1000).fill('cached') };
    registry.register(cached, 'cached');
    cache.push(cached);
  })();

  let events = 0;
  /** @type {Event | null} */
  let seen = null;
  let cachedDuringListener = -1;
  const onWarning = (/** @type {Event} */ e) => {
    events++;
    seen = e;
    cachedDuringListener = cache.length;
    // What the App should do: throw away what can be obtained again
    cache.length = 0;
  };
  application.addEventListener('memorywarning', onWarning);

  // Let this task finish first, then send the warning: registration and filling the cache both
  // happen in this task
  return new Promise((resolve) => { setTimeout(resolve, 0); }).then(() => {
    example.call('simulateMemoryWarning');
    const { storage } = application;
    const tickKey = 'nacre.acceptance.memoryTick';
    const noop = () => {};
    storage.addEventListener('change', noop);
    const t0 = performance.now();
    let tick = 0;
    return new Promise((resolve) => {
      const step = () => {
        if (registry === null) return;
        if ((collected && events > 0) || performance.now() - t0 > 3000) {
          storage.removeEventListener('change', noop);
          storage.remove(tickKey);
          resolve(undefined);
          return;
        }
        storage.set(tickKey, tick++);
        setTimeout(step, 50);
      };
      setTimeout(step, 50);
    });
  }).then(() => {
    application.removeEventListener('memorywarning', onWarning);
    const event = /** @type {Event | null} */ (seen);
    assert('内存警告：memorywarning 到了一次', events, 1);
    assert('内存警告：target 是 application', event !== null && event.target === application, true);
    assert('内存警告：不能取消', event !== null && event.cancelable, false);
    assert('内存警告：监听器执行时缓存里的对象还在', cachedDuringListener, 1);
    assert('内存警告：监听器放掉的对象，警告之后 3 秒内被回收了', collected, true);
  });
}
