// Timers and performance
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
(function (ctx) {
  'use strict';

  const { define, native } = ctx;

  // ---------- Timers ----------
  //
  // This is a Web API, not one we designed - every async API we design
  // returns a Promise, and setTimeout is callback-based. It is provided because it is the
  // foundation of the ecosystem: downleveled async/await code, debounce and test frameworks all
  // assume it exists. For the Promise form, wrap it in one line: await new Promise(r =>
  // setTimeout(r, 100))
  //
  // Scheduling is in the native layer: a min-heap ordered by (due time, registration sequence
  // number) + one wakeup source. Timers due at the same time run in registration order (required by
  // the HTML spec), and one wakeup occupies the main thread for at most 8ms; beyond that it yields
  // so the run loop can render.

  function normalizeDelay(value) {
    const ms = Number(value);
    return Number.isFinite(ms) && ms > 0 ? ms : 0;
  }
  function addTimer(handler, delay, args, repeats, who) {
    if (typeof handler !== 'function') {
      throw new TypeError(who + ': the first argument must be a function');
    }
    // Passing extra arguments through is standard behavior: setTimeout(fn, 0, a, b) calls fn with
    // (a, b)
    const callback = args.length === 0 ? handler : () => handler(...args);
    return native.addTimer(callback, normalizeDelay(delay), repeats);
  }

  define(globalThis, 'setTimeout', function setTimeout(handler, delay, ...args) {
    return addTimer(handler, delay, args, false, 'setTimeout');
  });
  define(globalThis, 'setInterval', function setInterval(handler, delay, ...args) {
    return addTimer(handler, delay, args, true, 'setInterval');
  });
  // An unknown id is silently ignored, as on the Web
  define(globalThis, 'clearTimeout', function clearTimeout(id) {
    if (id != null) native.removeTimer(Number(id) | 0);
  });
  define(globalThis, 'clearInterval', function clearInterval(id) {
    if (id != null) native.removeTimer(Number(id) | 0);
  });
  // Not a timer but a microtask: it runs at the current task's microtask checkpoint, without
  // waiting for the next turn. Also something the ecosystem assumes exists.
  define(globalThis, 'queueMicrotask', function queueMicrotask(callback) {
    if (typeof callback !== 'function') {
      throw new TypeError('queueMicrotask: the argument must be a function');
    }
    Promise.resolve().then(callback);
  });

  // ---- performance ----
  //
  // Upper-layer API, as on the Web: Node, Deno and browsers all have this global. Only now() and
  // timeOrigin; the mark / measure group can be written in JS.
  //
  // The clock is in the engine's C++ (steady_clock) and does not depend on iOS. Its zero is the
  // moment the engine was created, before any line of JS
  const perfTimeOrigin = native.timeOrigin();
  let allowPerformance = false;
  class Performance {
    constructor() {
      if (!allowPerformance) throw new TypeError('Illegal constructor');
    }
    // Milliseconds, with a fraction. Only good for computing differences: it is not a date
    now() { return native.now(); }
    // The Unix timestamp in milliseconds that now()'s zero corresponds to
    get timeOrigin() { return perfTimeOrigin; }
    toJSON() { return { timeOrigin: perfTimeOrigin }; }
  }
  allowPerformance = true;
  const performance = new Performance();
  allowPerformance = false;
  define(globalThis, 'Performance', Performance);
  define(globalThis, 'performance', performance);
})
