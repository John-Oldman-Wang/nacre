// Background tasks: application.runBackgroundTask(work, { name }) and
// application.backgroundTimeRemaining. The native side is in NacreBackgroundTask.mm.
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
//
// In UIKit it is a pair of calls (get a number at the start, hand it back when done), and a task
// you forget to hand back stays occupied forever. Here it is wrapped as "pass a function": the task
// ends when the Promise returned by work settles. When the system is about to run out of time, the
// signal work receives is aborted and the runtime ends the task right away, without waiting for
// work. The same shape as the Web's navigator.locks.request(name, fn): the caller's function
// decides how long it is held.
(function (ctx) {
  'use strict';

  const { define, describeValue, nativeClassCallValue, registerBlock, releaseBlock, toTextOrNull } = ctx;

  /** @param {string} message */
  function timeoutError(message) {
    const err = new Error(message);
    err.name = 'TimeoutError';
    return err;
  }

  define(Application.prototype, 'runBackgroundTask', function runBackgroundTask(work, options) {
    // A method that returns a Promise rejects on bad arguments rather than throwing synchronously
    // (the Web IDL convention)
    if (typeof work !== 'function') {
      return Promise.reject(new TypeError(
        'runBackgroundTask needs a function, got ' + describeValue(work)));
    }
    if (options != null && typeof options !== 'object') {
      return Promise.reject(new TypeError(
        'runBackgroundTask options must be an object, got ' + describeValue(options)));
    }
    const name = options != null && options.name !== undefined ? toTextOrNull(options.name) : null;

    const controller = new AbortController();
    let ended = false;
    // The system is about to run out of time: native calls back on the spot, and the task is ended
    // as soon as this returns
    const blockId = registerBlock(() => {
      ended = true;
      controller.abort(timeoutError('Background time expired'));
    }, true);
    const task = nativeClassCallValue('UIApplication', 'beginBackgroundTaskWithName:expirationHandler:',
                                      [name, blockId]);
    if (task === 0) {
      // The system refuses (no background time left). work still runs, with the signal aborted from
      // the start
      ended = true;
      releaseBlock(blockId);
      controller.abort(timeoutError('No background time available'));
    }
    const finish = () => {
      if (!ended) {
        ended = true;
        nativeClassCallValue('UIApplication', 'endBackgroundTask:', [task]);
      }
      releaseBlock(blockId);
    };

    let result;
    try {
      result = Promise.resolve(work(controller.signal));
    } catch (err) {
      result = Promise.reject(err);
    }
    return result.finally(finish);
  });

  // Seconds remaining. Infinity in the foreground (the system gives DBL_MAX, which native turns
  // into null for the bridge)
  Object.defineProperty(Application.prototype, 'backgroundTimeRemaining', {
    configurable: true,
    enumerable: false,
    get() {
      const remaining = nativeClassCallValue('UIApplication', 'backgroundTimeRemaining', []);
      return remaining === null ? Infinity : remaining;
    },
  });
})
