// Interactive window insets animation control:
// WindowInsetsController.prototype.controlWindowInsetsAnimation and WindowInsetsAnimationController.
// The native side is WindowInsetsControlDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    EventTarget,
    addEventListenerOn,
    define,
    defineNativeClass,
    describeValue,
    enumArgument,
    isDestroyed,
    kHandle,
    kSubscribe,
    makeInsets,
    nativeCall,
    nativeCallAsync,
    nativeClassCallValue,
    nativeGet,
    nativeOnly,
    onActivityRelease,
    removeEventListenerOn,
    requireInstance,
    windowInsetsControllerActivity,
  } = ctx;

  const { BaseInterpolator, WindowInsetsController } = globalThis;

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const failed = (method, on) => "Failed to execute '" + method + "' on '" + on + "'";

  function requireController(obj, what) {
    if (!isObject(obj) || !(obj instanceof WindowInsetsAnimationController) || obj[kHandle] === undefined) {
      throw new TypeError(what + ': Illegal invocation');
    }
  }

  function unwrapError(result) {
    if (result !== null && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, '@error')) {
      const err = result['@error'];
      throw new ctx.DOMException(err.message, err.name);
    }
    return result;
  }

  function toInsetsDp(v, what) {
    if (v === null || typeof v !== 'object') {
      throw new TypeError(what + ': insets must be an Insets or an object, got ' + describeValue(v));
    }
    const out = [];
    for (const side of ['left', 'top', 'right', 'bottom']) {
      const raw = v[side];
      if (raw === undefined) {
        out.push(0);
      } else {
        const n = Number(raw);
        if (!Number.isFinite(n)) {
          throw new TypeError(what + ': insets.' + side + ' must be a finite number, got ' + describeValue(raw));
        }
        out.push(n);
      }
    }
    return out;
  }

  function toUnit(v, fallback, what) {
    if (v === undefined) return fallback;
    const n = Number(v);
    if (!Number.isFinite(n)) {
      throw new TypeError(what + ': expected a finite number, got ' + describeValue(v));
    }
    if (n < 0 || n > 1) {
      throw new RangeError(what + ': expected a number between 0 and 1, got ' + n);
    }
    return n;
  }

  // Immutable values cached per WindowInsetsAnimationController
  const cached = new WeakMap();
  function cacheOf(ctrl) {
    let rec = cached.get(ctrl);
    if (rec === undefined) {
      rec = Object.create(null);
      cached.set(ctrl, rec);
    }
    return rec;
  }

  // Keep active controllers alive until 'finish' or 'cancel' fires
  const active = new Set();

  class WindowInsetsAnimationController extends EventTarget {
    constructor() {
      super();
      nativeOnly(new.target);
    }

    get types() {
      requireController(this, 'types');
      const rec = cacheOf(this);
      if (rec.types === undefined) rec.types = Object.freeze(nativeGet(this, 'types'));
      return rec.types;
    }

    get shownStateInsets() {
      requireController(this, 'shownStateInsets');
      const rec = cacheOf(this);
      if (rec.shownStateInsets === undefined) rec.shownStateInsets = makeInsets(...nativeGet(this, 'shownStateInsets'));
      return rec.shownStateInsets;
    }

    get hiddenStateInsets() {
      requireController(this, 'hiddenStateInsets');
      const rec = cacheOf(this);
      if (rec.hiddenStateInsets === undefined) rec.hiddenStateInsets = makeInsets(...nativeGet(this, 'hiddenStateInsets'));
      return rec.hiddenStateInsets;
    }

    get currentInsets() {
      requireController(this, 'currentInsets');
      return makeInsets(...nativeGet(this, 'currentInsets'));
    }

    get currentAlpha() {
      requireController(this, 'currentAlpha');
      return nativeGet(this, 'currentAlpha');
    }

    get currentFraction() {
      requireController(this, 'currentFraction');
      return nativeGet(this, 'currentFraction');
    }

    get isReady() {
      requireController(this, 'isReady');
      return nativeGet(this, 'isReady');
    }

    get isFinished() {
      requireController(this, 'isFinished');
      return nativeGet(this, 'isFinished');
    }

    get isCancelled() {
      requireController(this, 'isCancelled');
      return nativeGet(this, 'isCancelled');
    }

    get hasZeroInsetsException() {
      requireController(this, 'hasZeroInsetsException');
      const rec = cacheOf(this);
      if (rec.hasZeroInsetsException === undefined) {
        rec.hasZeroInsetsException = nativeGet(this, 'hasZeroInsetsException');
      }
      return rec.hasZeroInsetsException;
    }

    setInsetsAndAlpha(insets, alpha, fraction) {
      const what = failed('setInsetsAndAlpha', 'WindowInsetsAnimationController');
      requireController(this, what);
      if (arguments.length < 1) {
        throw new TypeError(what + ': 1 argument required, but only 0 present.');
      }
      const [left, top, right, bottom] = toInsetsDp(insets, what);
      const a = toUnit(alpha, 1, what + ': alpha');
      const f = toUnit(fraction, 0, what + ': fraction');
      unwrapError(nativeCall(this, 'setInsetsAndAlpha', [left, top, right, bottom, a, f]));
    }

    finish(shown) {
      const what = failed('finish', 'WindowInsetsAnimationController');
      requireController(this, what);
      if (arguments.length < 1) {
        throw new TypeError(what + ': 1 argument required, but only 0 present.');
      }
      unwrapError(nativeCall(this, 'finish', [Boolean(shown)]));
    }

    [kSubscribe](type, on) {}
  }
  defineNativeClass('WindowInsetsAnimationController', WindowInsetsAnimationController);

  // ---- WindowInsetsController.prototype.controlWindowInsetsAnimation ----

  let lastToken = 0;
  const pendingByActivity = new WeakMap(); // Activity -> Set(cancelFn)

  onActivityRelease((activity) => {
    const set = pendingByActivity.get(activity);
    if (set === undefined) return;
    for (const cancel of [...set]) cancel();
    pendingByActivity.delete(activity);
  });

  function abortReasonOf(signal) {
    if (signal.reason instanceof Error && signal.reason.name === 'AbortError') return signal.reason;
    return new ctx.DOMException('The operation was aborted', 'AbortError');
  }

  function toControllableTypes(v, what) {
    if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': types: expected an array of names, got ' + describeValue(v));
    }
    return Array.from(v, (item) => enumArgument('controllableInsetsType', item, what + ': types'));
  }

  function toDuration(v, what) {
    if (v === undefined || v === null) return -1;
    const n = Number(v);
    if (!Number.isFinite(n)) {
      throw new TypeError(what + ': duration: expected a finite number or null, got ' + describeValue(v));
    }
    if (n < -1) {
      throw new RangeError(what + ': duration: expected a number not less than -1, got ' + n);
    }
    return n < 0 ? -1 : Math.round(n);
  }

  define(WindowInsetsController.prototype, 'controlWindowInsetsAnimation', function controlWindowInsetsAnimation(types, options) {
    try {
      const what = failed('controlWindowInsetsAnimation', 'WindowInsetsController');
      const activity = windowInsetsControllerActivity(this);
      if (activity === undefined || this[kHandle] === undefined) {
        throw new TypeError(what + ': Illegal invocation');
      }
      if (arguments.length < 1) {
        throw new TypeError(what + ': 1 argument required, but only 0 present.');
      }
      const names = toControllableTypes(types, what);
      const o = options == null ? {} : options;
      if (!isObject(o)) {
        throw new TypeError(what + ": parameter 2 is not of type 'object'.");
      }
      const duration = toDuration(o.duration, what);
      const interpolator = o.interpolator == null
        ? null
        : requireInstance(o.interpolator, BaseInterpolator, what + ': interpolator');
      const signal = o.signal == null ? undefined : o.signal;
      if (signal !== undefined && !(signal instanceof globalThis.AbortSignal)) {
        throw new TypeError(what + ': signal: expected an AbortSignal, got ' + describeValue(signal));
      }

      if (isDestroyed(activity)) {
        throw new ctx.DOMException(what + ': the activity has been destroyed', 'InvalidStateError');
      }
      if (signal !== undefined && signal.aborted) {
        return Promise.reject(abortReasonOf(signal));
      }

      const token = ++lastToken;
      const answer = nativeCallAsync(this, 'controlWindowInsetsAnimation',
                                     [activity, names, duration, interpolator, token]);

      return new Promise((resolve, reject) => {
        let settled = false;
        let controller = null;
        let activitySet = pendingByActivity.get(activity);
        if (activitySet === undefined) {
          activitySet = new Set();
          pendingByActivity.set(activity, activitySet);
        }

        const detachPending = () => {
          activitySet.delete(cancelOnDestroy);
        };

        const cleanupSignal = () => {
          if (signal !== undefined) removeEventListenerOn(signal, 'abort', onAbort);
        };

        const cancelNative = () => {
          nativeClassCallValue('@insetsControl', 'cancel', [token]);
        };

        const onAbort = () => {
          if (!settled) {
            settled = true;
            detachPending();
            cleanupSignal();
            cancelNative();
            reject(abortReasonOf(signal));
            return;
          }
          if (controller !== null && !controller.isFinished && !controller.isCancelled) {
            cleanupSignal();
            cancelNative();
          }
        };

        const cancelOnDestroy = () => {
          if (settled) return;
          settled = true;
          detachPending();
          cleanupSignal();
          cancelNative();
          reject(new ctx.DOMException(what + ': the activity has been destroyed', 'AbortError'));
        };

        activitySet.add(cancelOnDestroy);
        if (signal !== undefined) addEventListenerOn(signal, 'abort', onAbort, { once: true });

        answer.then((ctrl) => {
          if (settled) return;
          settled = true;
          detachPending();
          controller = ctrl;
          active.add(ctrl);
          const onEnd = () => {
            active.delete(ctrl);
            cleanupSignal();
          };
          addEventListenerOn(ctrl, 'finish', onEnd, { once: true });
          addEventListenerOn(ctrl, 'cancel', onEnd, { once: true });
          resolve(ctrl);
        }, (err) => {
          if (settled) return;
          settled = true;
          detachPending();
          cleanupSignal();
          reject(err);
        });
      });
    } catch (err) {
      return Promise.reject(err);
    }
  });
})
