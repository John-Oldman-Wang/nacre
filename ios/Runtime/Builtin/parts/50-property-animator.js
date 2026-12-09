// UIViewPropertyAnimator (with the UIViewAnimating / UIViewImplicitlyAnimating members), its two
// timing curves UICubicTimingParameters / UISpringTimingParameters, the CGVector struct and the
// finish event's class.
//
// One part of the built-in script: the whole file is a function expression. The runtime runs the
// parts in file-name order and calls each one once with the shared ctx.
//
// Two things here are not a plain bridge call:
//
// - **The animations functions wait for the animator to start.** They are filed per animator
//   (animationsOf) under a number; native keeps a block that asks for that number with the
//   internal sync event @animate when UIKit runs it. Kept next to the wrapper, an animator that is
//   never started takes its functions with it when it is collected. An exception thrown in one
//   reaches the caller of the method that started the animator, like UIView.animateWithDuration.
//
// - **UIKit holds a running animator; so does the class here.** An animator that is not inactive
//   is in the class's 'active' edge, so that a running animator nobody references keeps its
//   wrapper and listeners until it finishes. It leaves on @finished (native fires it right after
//   finish) or on stopAnimation(true).
(function (ctx) {
  'use strict';

  const {
    POINT_FIELDS,
    constructNative,
    callWithBlock,
    define,
    defineEventClass,
    defineNativeClass,
    describeValue,
    disown,
    has,
    internalEventHandlers,
    kSubscribe,
    nativeCall,
    nativeClassCall,
    nativeGet,
    nativeGetOwned,
    nativeSet,
    ownOne,
    requireNative,
    structArg,
    subscribeNative,
    toBoolean,
    toNumber,
    toPoint,
  } = ctx;

  // ---- CGVector ----
  function defineStructFields(target, fields) {
    for (const [name, value] of fields) {
      Object.defineProperty(target, name, {
        enumerable: true,
        get: () => value,
        set() {
          throw new TypeError(
            name + ' is read-only: structs are values, assign a whole new one instead');
        },
      });
    }
    Object.preventExtensions(target);
  }
  const num = (v) => (v === undefined ? 0 : toNumber(v, 'a struct field'));
  const CGVector = define(globalThis, 'CGVector', class CGVector {
    constructor(dx, dy) {
      defineStructFields(this, [['dx', num(dx)], ['dy', num(dy)]]);
    }
    toString() { return 'CGVector(' + this.dx + ', ' + this.dy + ')'; }
  });
  // structuredClone refuses these pure JS structs by name; the list is read on the first clone
  ctx.platformCloneClasses.push('CGVector');
  const VECTOR_FIELDS = ['dx', 'dy'];
  const toVector = (o) => (o == null ? null : new CGVector(o.dx, o.dy));

  // ---- The finish event ----
  const POSITIONS = ['end', 'start', 'current'];
  defineEventClass('UIViewAnimatingEvent', Event, {
    position: [(value, what) => {
      const name = String(value);
      if (!POSITIONS.includes(name)) {
        throw new TypeError(what + ' has no value ' + describeValue(value) +
                            '; expected one of: ' + POSITIONS.join(', '));
      }
      return name;
    }, null],
  }, {
    check(init, name) {
      if (init.position === undefined) {
        throw new TypeError("Failed to construct '" + name + "': position is required");
      }
    },
  });

  // ---- Timing curves ----
  function isTimingCurve(value) {
    return value instanceof UICubicTimingParameters || value instanceof UISpringTimingParameters;
  }
  // The four ways a curve is given, by the option names; used for "only one way" errors
  function curveWays(o, ways) {
    return Object.keys(ways).filter((way) => ways[way].some((key) => has(o, key)));
  }
  // All of a way's keys must be there
  function requireAll(o, keys, where) {
    for (const key of keys) {
      if (!has(o, key)) {
        throw new TypeError(where + ': ' + keys.join(', ') + ' go together; ' + key +
                            ' is missing');
      }
    }
  }

  const UITimingCurveProviderMembers = {
    get timingCurveType() {
      requireNative(this, 'timingCurveType');
      return nativeGet(this, 'timingCurveType');
    },
    get cubicTimingParameters() {
      requireNative(this, 'cubicTimingParameters');
      return nativeGetOwned(this, 'cubicTimingParameters');
    },
    get springTimingParameters() {
      requireNative(this, 'springTimingParameters');
      return nativeGetOwned(this, 'springTimingParameters');
    },
  };

  const CUBIC_WAYS = {
    animationCurve: ['animationCurve'],
    'controlPoint1/controlPoint2': ['controlPoint1', 'controlPoint2'],
  };
  defineNativeClass('UICubicTimingParameters', class UICubicTimingParameters extends NSObject {
    constructor(options) {
      super();
      const o = options == null ? {} : options;
      const ways = curveWays(o, CUBIC_WAYS);
      if (ways.length > 1) {
        throw new TypeError('UICubicTimingParameters: give the curve one way only, got ' +
                            ways.join(' and '));
      }
      let spec = null;
      if (ways[0] === 'animationCurve') {
        spec = { animationCurve: String(o.animationCurve) };
      } else if (ways.length === 1) {
        requireAll(o, CUBIC_WAYS['controlPoint1/controlPoint2'], 'UICubicTimingParameters');
        spec = {
          controlPoint1: structArg(o.controlPoint1, POINT_FIELDS, 'controlPoint1'),
          controlPoint2: structArg(o.controlPoint2, POINT_FIELDS, 'controlPoint2'),
        };
      }
      constructNative(this, new.target, 'UICubicTimingParameters', [spec]);
    }

    get animationCurve() {
      requireNative(this, 'animationCurve');
      return nativeGet(this, 'animationCurve');
    }
    get controlPoint1() {
      requireNative(this, 'controlPoint1');
      return toPoint(nativeGet(this, 'controlPoint1'));
    }
    get controlPoint2() {
      requireNative(this, 'controlPoint2');
      return toPoint(nativeGet(this, 'controlPoint2'));
    }
    get timingCurveType() {
      return Reflect.get(UITimingCurveProviderMembers, 'timingCurveType', this);
    }
    get cubicTimingParameters() {
      return Reflect.get(UITimingCurveProviderMembers, 'cubicTimingParameters', this);
    }
    get springTimingParameters() {
      return Reflect.get(UITimingCurveProviderMembers, 'springTimingParameters', this);
    }
  });

  const SPRING_WAYS = {
    dampingRatio: ['dampingRatio'],
    'mass/stiffness/damping': ['mass', 'stiffness', 'damping'],
    'duration/bounce': ['duration', 'bounce'],
  };
  defineNativeClass('UISpringTimingParameters', class UISpringTimingParameters extends NSObject {
    constructor(options) {
      super();
      const o = options == null ? {} : options;
      const ways = curveWays(o, SPRING_WAYS);
      if (ways.length > 1) {
        throw new TypeError('UISpringTimingParameters: give the spring one way only, got ' +
                            ways.join(' and '));
      }
      let spec = null;
      if (ways.length === 1) {
        const keys = SPRING_WAYS[ways[0]];
        requireAll(o, keys, 'UISpringTimingParameters');
        spec = {};
        for (const key of keys) spec[key] = toNumber(o[key], key);
        if (has(o, 'initialVelocity')) {
          spec.initialVelocity = structArg(o.initialVelocity, VECTOR_FIELDS, 'initialVelocity');
        }
      } else if (has(o, 'initialVelocity')) {
        throw new TypeError('UISpringTimingParameters: initialVelocity goes with dampingRatio, ' +
                            'mass/stiffness/damping or duration/bounce');
      }
      constructNative(this, new.target, 'UISpringTimingParameters', [spec]);
    }

    get initialVelocity() {
      requireNative(this, 'initialVelocity');
      return toVector(nativeGet(this, 'initialVelocity'));
    }
    get timingCurveType() {
      return Reflect.get(UITimingCurveProviderMembers, 'timingCurveType', this);
    }
    get cubicTimingParameters() {
      return Reflect.get(UITimingCurveProviderMembers, 'cubicTimingParameters', this);
    }
    get springTimingParameters() {
      return Reflect.get(UITimingCurveProviderMembers, 'springTimingParameters', this);
    }
  });

  // ---- The animator ----

  // animator -> Map(number -> function): animations waiting for UIKit to run them
  const animationsOf = new WeakMap();
  let nextAnimation = 1;
  // How deep we are in calls that may run animations, and the first exception one of them threw:
  // it is rethrown to the outermost caller once native has returned
  let depth = 0;
  let failure = null;

  function fileAnimation(animator, fn) {
    let map = animationsOf.get(animator);
    if (map === undefined) animationsOf.set(animator, (map = new Map()));
    const number = nextAnimation++;
    map.set(number, fn);
    return number;
  }

  // UIKit runs a kept block: run the function filed under that number
  internalEventHandlers.set('@animate', (animator, payload) => {
    const map = animationsOf.get(animator);
    const number = payload !== null && typeof payload === 'object' ? payload.id : undefined;
    const fn = map === undefined ? undefined : map.get(number);
    if (fn === undefined) return;
    map.delete(number);
    try {
      fn.call(undefined);
    } catch (err) {
      // Inside a call from JS: hand it to that caller. Otherwise (a delayed start) it is reported
      // through application's error event
      if (depth === 0) throw err;
      if (failure === null) failure = { err };
    }
  });

  // Native fired this right after finish: let go if it did not start again in the meantime
  internalEventHandlers.set('@finished', (animator) => {
    syncActive(animator);
  });

  // The class holds every animator that is not inactive, as UIKit does
  function syncActive(animator) {
    if (nativeGet(animator, 'state') === 'inactive') {
      disown(UIViewPropertyAnimator, 'active', animator);
    } else {
      ownOne(UIViewPropertyAnimator, 'active', animator);
    }
  }

  // A call that may make the animator active (and so run its animations)
  function activating(animator, call) {
    depth++;
    let threw = false;
    let error;
    let result;
    try {
      result = call();
    } catch (err) {
      threw = true;
      error = err;
    } finally {
      depth--;
    }
    syncActive(animator);
    if (depth === 0 && failure !== null) {
      const pending = failure;
      failure = null;
      if (!threw) throw pending.err;
    }
    if (threw) throw error;
    return result;
  }

  function seconds(value, what) {
    const n = toNumber(value, what);
    if (n < 0) throw new RangeError(what + ' must not be negative, got ' + n);
    return n;
  }

  const ANIMATOR_WAYS = {
    timingParameters: ['timingParameters'],
    curve: ['curve'],
    'controlPoint1/controlPoint2': ['controlPoint1', 'controlPoint2'],
    dampingRatio: ['dampingRatio'],
  };

  const UIViewPropertyAnimator = defineNativeClass('UIViewPropertyAnimator',
                                                   class UIViewPropertyAnimator extends NSObject {
    constructor(duration, options) {
      super();
      const time = seconds(duration, 'duration');
      const o = options == null ? {} : options;
      const ways = curveWays(o, ANIMATOR_WAYS);
      if (ways.length > 1) {
        throw new TypeError('UIViewPropertyAnimator: give the curve one way only, got ' +
                            ways.join(' and '));
      }
      if (has(o, 'animations') && typeof o.animations !== 'function') {
        throw new TypeError('UIViewPropertyAnimator: animations must be a function');
      }
      let spec = null;
      let parameters = null;
      if (ways[0] === 'timingParameters') {
        if (!isTimingCurve(o.timingParameters)) {
          throw new TypeError('timingParameters needs a UICubicTimingParameters or a ' +
                              'UISpringTimingParameters, got ' +
                              describeValue(o.timingParameters));
        }
        parameters = o.timingParameters;
      } else if (ways[0] === 'curve') {
        spec = { curve: String(o.curve) };
      } else if (ways[0] === 'dampingRatio') {
        spec = { dampingRatio: toNumber(o.dampingRatio, 'dampingRatio') };
      } else if (ways.length === 1) {
        requireAll(o, ANIMATOR_WAYS['controlPoint1/controlPoint2'], 'UIViewPropertyAnimator');
        spec = {
          controlPoint1: structArg(o.controlPoint1, POINT_FIELDS, 'controlPoint1'),
          controlPoint2: structArg(o.controlPoint2, POINT_FIELDS, 'controlPoint2'),
        };
      }
      constructNative(this, new.target, 'UIViewPropertyAnimator', [time, spec, parameters]);
      if (has(o, 'animations')) {
        nativeCall(this, 'addAnimations:', [fileAnimation(this, o.animations)]);
      }
    }

    // Created and started; the animations run inside this call
    static runningPropertyAnimatorWithDuration(duration, options) {
      const time = seconds(duration, 'duration');
      const o = options == null ? {} : options;
      if (typeof o.animations !== 'function') {
        throw new TypeError(
          'UIViewPropertyAnimator.runningPropertyAnimatorWithDuration: animations must be a ' +
          'function');
      }
      const delay = has(o, 'delay') ? seconds(o.delay, 'delay') : 0;
      if (has(o, 'options') && !Array.isArray(o.options)) {
        throw new TypeError('options must be an array of option names');
      }
      const names = has(o, 'options') ? o.options.map((name) => String(name)) : [];
      let made = null;
      callWithBlock(o.animations, (block) => {
        made = nativeClassCall(
          'UIViewPropertyAnimator',
          'runningPropertyAnimatorWithDuration:delay:options:animations:completion:',
          [time, delay, names, block]);
        // Before an exception from animations is rethrown: it is running either way
        if (made !== null) ownOne(UIViewPropertyAnimator, 'active', made);
      });
      return made;
    }

    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    get timingParameters() {
      requireNative(this, 'timingParameters');
      return nativeGetOwned(this, 'timingParameters');
    }
    get duration() { requireNative(this, 'duration'); return nativeGet(this, 'duration'); }
    get delay() { requireNative(this, 'delay'); return nativeGet(this, 'delay'); }
    get isUserInteractionEnabled() {
      requireNative(this, 'isUserInteractionEnabled');
      return nativeGet(this, 'isUserInteractionEnabled');
    }
    set isUserInteractionEnabled(value) {
      requireNative(this, 'isUserInteractionEnabled');
      nativeSet(this, 'isUserInteractionEnabled', toBoolean(value));
    }
    get isManualHitTestingEnabled() {
      requireNative(this, 'isManualHitTestingEnabled');
      return nativeGet(this, 'isManualHitTestingEnabled');
    }
    set isManualHitTestingEnabled(value) {
      requireNative(this, 'isManualHitTestingEnabled');
      nativeSet(this, 'isManualHitTestingEnabled', toBoolean(value));
    }
    get isInterruptible() {
      requireNative(this, 'isInterruptible');
      return nativeGet(this, 'isInterruptible');
    }
    set isInterruptible(value) {
      requireNative(this, 'isInterruptible');
      nativeSet(this, 'isInterruptible', toBoolean(value));
    }
    get scrubsLinearly() {
      requireNative(this, 'scrubsLinearly');
      return nativeGet(this, 'scrubsLinearly');
    }
    set scrubsLinearly(value) {
      requireNative(this, 'scrubsLinearly');
      nativeSet(this, 'scrubsLinearly', toBoolean(value));
    }
    get pausesOnCompletion() {
      requireNative(this, 'pausesOnCompletion');
      return nativeGet(this, 'pausesOnCompletion');
    }
    set pausesOnCompletion(value) {
      requireNative(this, 'pausesOnCompletion');
      nativeSet(this, 'pausesOnCompletion', toBoolean(value));
    }
    get flushUpdates() {
      requireNative(this, 'flushUpdates');
      return nativeGet(this, 'flushUpdates');
    }
    set flushUpdates(value) {
      requireNative(this, 'flushUpdates');
      nativeSet(this, 'flushUpdates', toBoolean(value));
    }

    // ---- From UIViewAnimating ----
    get state() { requireNative(this, 'state'); return nativeGet(this, 'state'); }
    get isRunning() { requireNative(this, 'isRunning'); return nativeGet(this, 'isRunning'); }
    get isReversed() { requireNative(this, 'isReversed'); return nativeGet(this, 'isReversed'); }
    set isReversed(value) {
      requireNative(this, 'isReversed');
      nativeSet(this, 'isReversed', toBoolean(value));
    }
    get fractionComplete() {
      requireNative(this, 'fractionComplete');
      return nativeGet(this, 'fractionComplete');
    }
    // Writing it to an inactive animator makes it active: the animations run here
    set fractionComplete(value) {
      requireNative(this, 'fractionComplete');
      const fraction = toNumber(value, 'fractionComplete');
      activating(this, () => nativeSet(this, 'fractionComplete', fraction));
    }
    startAnimation() {
      activating(this, () => nativeCall(this, 'startAnimation', []));
    }
    startAnimationAfterDelay(delay) {
      const time = seconds(delay, 'delay');
      activating(this, () => nativeCall(this, 'startAnimationAfterDelay:', [time]));
    }
    pauseAnimation() {
      activating(this, () => nativeCall(this, 'pauseAnimation', []));
    }
    stopAnimation(withoutFinishing) {
      const flag = toBoolean(withoutFinishing);
      activating(this, () => nativeCall(this, 'stopAnimation:', [flag]));
    }
    finishAnimationAtPosition(finalPosition) {
      nativeCall(this, 'finishAnimationAtPosition:', [String(finalPosition)]);
    }

    // ---- From UIViewImplicitlyAnimating ----
    addAnimations(animation, options) {
      if (typeof animation !== 'function') {
        throw new TypeError('addAnimations: animation must be a function, got ' +
                            describeValue(animation));
      }
      const o = options == null ? {} : options;
      let factor = null;
      if (has(o, 'delayFactor')) {
        factor = toNumber(o.delayFactor, 'delayFactor');
        if (factor < 0 || factor > 1) {
          throw new RangeError('delayFactor must be between 0 and 1, got ' + factor);
        }
      }
      requireNative(this, 'addAnimations');
      const number = fileAnimation(this, animation);
      activating(this, () => {
        if (factor === null) nativeCall(this, 'addAnimations:', [number]);
        else nativeCall(this, 'addAnimations:delayFactor:', [number, factor]);
      });
    }
    continueAnimationWithTimingParameters(parameters, options) {
      if (parameters != null && !isTimingCurve(parameters)) {
        throw new TypeError('continueAnimationWithTimingParameters needs a ' +
                            'UICubicTimingParameters, a UISpringTimingParameters or null, got ' +
                            describeValue(parameters));
      }
      const o = options == null ? {} : options;
      if (!has(o, 'durationFactor')) {
        throw new TypeError('continueAnimationWithTimingParameters: durationFactor is required');
      }
      const factor = toNumber(o.durationFactor, 'durationFactor');
      if (factor < 0) throw new RangeError('durationFactor must not be negative, got ' + factor);
      const curve = parameters == null ? null : parameters;
      activating(this, () => nativeCall(
        this, 'continueAnimationWithTimingParameters:durationFactor:', [curve, factor]));
    }
  });
})
