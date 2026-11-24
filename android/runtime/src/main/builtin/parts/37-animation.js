// Animation: interpolators (the BaseInterpolator family), Animator / ValueAnimator /
// ObjectAnimator, the ViewPropertyAnimator of view.animate(); the global requestAnimationFrame /
// cancelAnimationFrame; the system's animation duration scale (ValueAnimator.durationScale and the
// animatordurationscalechange event on application).
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Rules:
// - The shape follows Java: chained view.animate().alpha(0).setDuration(300); arguments are
//   positional.
// - Notifications are events, not callbacks and not Promises: an animator is reused
//   (view.animate() returns the same one every time), so ending is something that happens many
//   times. Event names follow AnimatorListener: start, end, cancel, repeat, pause, resume, update;
//   when canceled, cancel comes first, then end (the Web's finish is not sent on cancel; the
//   meaning differs, so it is not borrowed). Events carry no data; read the value from
//   animatedValue. withStartAction / withEndAction / setListener are not bound.
// - Java setters that return this (setDuration…) are offered both as properties and as chainable
//   methods; those that return void are properties only.
// - Interpolators are native classes with constructor arguments as in Java; a JS function cannot
//   be an interpolator (JS does not implement Java classes).
// - requestAnimationFrame follows the Web: the callback gets this frame's time (milliseconds, same
//   origin as performance.now()). Like the tick of CADisplayLink on iOS, it is an ordinary event,
//   dispatched on the next turn.
//
// The native side is AnimationDomain.kt in android/runtime.
(function (ctx) {
  'use strict';

  const {
    EventTarget,
    Event,
    colorArgument,
    colorText,
    constructNative,
    define,
    defineNativeClass,
    describeValue,
    kHandle,
    kSubscribe,
    native,
    nativeCall,
    nativeCallObject,
    nativeClassCallValue,
    nativeClassNames,
    nativeClassObject,
    nativeGet,
    nativeSet,
    own,
    requireInstance,
    subscribeNative,
    toInteger,
    toNumber,
    toText,
  } = ctx;
  const { View } = globalThis;

  // ---- Helpers ----

  function requireArgs(args, count, what) {
    if (args.length < count) {
      throw new TypeError("Failed to execute '" + what + "': " + count + ' argument' +
                          (count > 1 ? 's' : '') + ' required, but only ' + args.length + ' present.');
    }
  }
  function addAccessors(proto, accessors) {
    for (const [name, [get, set]] of Object.entries(accessors)) {
      Object.defineProperty(proto, name, { get, set, enumerable: false, configurable: true });
    }
  }
  // Names can be Symbols (kSubscribe), so use Reflect.ownKeys, not Object.entries
  function addMethods(proto, methods) {
    for (const name of Reflect.ownKeys(methods)) {
      Object.defineProperty(proto, name, {
        value: methods[name], writable: true, enumerable: false, configurable: true,
      });
    }
  }
  // The native class nearest to cls on the prototype chain
  function nearestNative(cls) {
    let c = cls;
    while (typeof c === 'function' && !nativeClassNames.has(c)) c = Object.getPrototypeOf(c);
    return c;
  }
  const integerProp = (name) => [
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, toInteger(v, name)); },
  ];
  const readOnly = (name) => [function () { return nativeGet(this, name); }, undefined];
  // A list of numbers (the values of ofFloat…): at least one, each converted per Web IDL
  function numbers(values, where) {
    if (values.length < 1) throw new TypeError(where + ': at least one value is required');
    return values.map((v) => toNumber(v, where));
  }
  function integers(values, where) {
    if (values.length < 1) throw new TypeError(where + ': at least one value is required');
    return values.map((v) => toInteger(v, where));
  }
  function colors(values, where) {
    if (values.length < 1) throw new TypeError(where + ': at least one value is required');
    return values.map((v) => colorArgument(where, v));
  }
  // A native object (an ObjectAnimator's target can be any native object)
  function requireNativeObject(v, where) {
    if (v == null || v[kHandle] === undefined) {
      throw new TypeError(where + ': expected a native object, got ' + describeValue(v));
    }
    return v;
  }

  // ---- Interpolators ----

  class BaseInterpolator {
    constructor() {
      if (nearestNative(new.target) === BaseInterpolator) {
        throw new TypeError('Illegal constructor: BaseInterpolator is abstract and cannot be constructed; ' +
                            'use LinearInterpolator, PathInterpolator or another interpolator');
      }
    }

    // Progress in time (0–1) → progress in value (may go outside 0–1: overshoot, anticipation)
    getInterpolation(input) {
      requireArgs(arguments, 1, 'getInterpolation');
      return nativeCall(this, 'getInterpolation', [toNumber(input, 'getInterpolation')]);
    }
  }
  defineNativeClass('BaseInterpolator', BaseInterpolator);

  // Constructor arguments are all optional numbers (at most max of them), following Java's
  // constructors
  function defineInterpolator(name, max, required = 0) {
    const cls = {
      [name]: class extends BaseInterpolator {
        constructor(...args) {
          super();
          const where = "Failed to construct '" + name + "'";
          if (args.length < required) requireArgs(args, required, name);
          const values = args.slice(0, max).map((v) => toNumber(v, where));
          constructNative(this, new.target, name, values);
        }
      },
    }[name];
    defineNativeClass(name, cls);
    return cls;
  }
  defineInterpolator('LinearInterpolator', 0);
  // factor: larger is steeper, default 1 (t²)
  defineInterpolator('AccelerateInterpolator', 1);
  defineInterpolator('DecelerateInterpolator', 1);
  defineInterpolator('AccelerateDecelerateInterpolator', 0);
  // tension: how far it goes back (past the end), default 2
  defineInterpolator('AnticipateInterpolator', 1);
  defineInterpolator('OvershootInterpolator', 1);
  // tension, extraTension (default 1.5)
  defineInterpolator('AnticipateOvershootInterpolator', 2);
  defineInterpolator('BounceInterpolator', 0);
  // cycles: how many times back and forth; required
  defineInterpolator('CycleInterpolator', 1, 1);

  // Bezier curves: (controlX, controlY) is quadratic, (x1, y1, x2, y2) is cubic (CSS's
  // cubic-bezier). Java throws IllegalArgumentException when the curve loops back
  class PathInterpolator extends BaseInterpolator {
    constructor(...args) {
      super();
      if (args.length !== 2 && args.length !== 4) {
        throw new TypeError("Failed to construct 'PathInterpolator': expected 2 or 4 numbers, got " + args.length);
      }
      const where = "Failed to construct 'PathInterpolator'";
      constructNative(this, new.target, 'PathInterpolator', args.map((v) => toNumber(v, where)));
    }
  }
  defineNativeClass('PathInterpolator', PathInterpolator);

  const interpolatorOrNull = (v, where) => (v == null ? null : requireInstance(v, BaseInterpolator, where));

  // ---- Animator / ValueAnimator / ObjectAnimator ----

  // Running animators: Java's animation scheduler holds them, and JS also holds their wrappers
  // until end. Otherwise an animator JS keeps no variable for could have its wrapper collected
  // mid-run, taking its listeners with it
  const running = new Set();
  const release = (e) => { running.delete(e.target); };
  function hold(animator) {
    running.add(animator);
    animator.addEventListener('end', release);
  }

  // Only update needs to be reported to native (once per frame, installed only when someone
  // subscribes); native always dispatches the others
  const animatorSubscribe = {
    [kSubscribe](type, on) {
      if (type === 'update') subscribeNative(this, type, on);
    },
  };

  class Animator extends EventTarget {
    constructor() {
      super();
      if (nearestNative(new.target) === Animator) {
        throw new TypeError('Illegal constructor: Animator is abstract and cannot be constructed; ' +
                            'use ValueAnimator or ObjectAnimator');
      }
    }

    start() { hold(this); nativeCall(this, 'start', []); }
    // Stop at the current value; dispatch cancel, then end
    cancel() { nativeCall(this, 'cancel', []); }
    // Jump to the end; dispatch end
    end() { hold(this); nativeCall(this, 'end', []); }
    pause() { nativeCall(this, 'pause', []); }
    resume() { nativeCall(this, 'resume', []); }

    // Returns itself (Java's setDuration returns this), so calls can be chained
    setDuration(duration) {
      requireArgs(arguments, 1, 'setDuration');
      this.duration = duration;
      return this;
    }
  }
  addAccessors(Animator.prototype, {
    // Milliseconds. Java throws IllegalArgumentException for negative values
    duration: integerProp('duration'),
    startDelay: integerProp('startDelay'),
    // Writing null makes Java use LinearInterpolator. The animator holds it
    interpolator: [
      function () { return own(this, 'interpolator', nativeCallObject(this, 'getInterpolator', [])); },
      function (v) {
        const i = interpolatorOrNull(v, 'interpolator');
        nativeCall(this, 'setInterpolator', [i]);
        own(this, 'interpolator', i);
      },
    ],
    // Total duration including delay and repeats, milliseconds; 'infinite' for infinite repeats
    totalDuration: readOnly('totalDuration'),
    isRunning: readOnly('isRunning'),
    isStarted: readOnly('isStarted'),
    isPaused: readOnly('isPaused'),
  });
  addMethods(Animator.prototype, animatorSubscribe);
  defineNativeClass('Animator', Animator);

  const kFactory = Symbol('factory');

  class ValueAnimator extends Animator {
    // new ValueAnimator() is empty; give it values with setFloatValues / setIntValues. The usual
    // way is the factories such as ofFloat
    constructor(token, kind, values) {
      super();
      constructNative(this, new.target, 'ValueAnimator', token === kFactory ? [kind, values] : []);
    }

    static ofFloat(...values) {
      return new ValueAnimator(kFactory, 'ofFloat', numbers(values, 'ofFloat'));
    }
    static ofInt(...values) {
      return new ValueAnimator(kFactory, 'ofInt', integers(values, 'ofInt'));
    }
    // Color animation: the values are CSS color strings, and animatedValue reads back as one too
    static ofArgb(...values) {
      return new ValueAnimator(kFactory, 'ofArgb', colors(values, 'ofArgb'));
    }

    // The system's animator duration scale (developer options, "Remove animations" in
    // accessibility). 0 means animations end as soon as they start
    static get durationScale() { return nativeClassCallValue('@animation', 'durationScale', []); }
    static areAnimatorsEnabled() { return nativeClassCallValue('@animation', 'areAnimatorsEnabled', []); }

    // Play backward to the start
    reverse() { hold(this); nativeCall(this, 'reverse', []); }

    // Jumps to a given fraction (0–1) without starting playback
    setCurrentFraction(fraction) {
      requireArgs(arguments, 1, 'setCurrentFraction');
      nativeCall(this, 'setCurrentFraction', [toNumber(fraction, 'setCurrentFraction')]);
    }
    setFloatValues(...values) {
      nativeCall(this, 'setFloatValues', [numbers(values, 'setFloatValues')]);
    }
    setIntValues(...values) {
      nativeCall(this, 'setIntValues', [integers(values, 'setIntValues')]);
    }
  }
  addAccessors(ValueAnimator.prototype, {
    // A count, or 'infinite'
    repeatCount: [
      function () { return nativeGet(this, 'repeatCount'); },
      function (v) { nativeSet(this, 'repeatCount', typeof v === 'string' ? v : toInteger(v, 'repeatCount')); },
    ],
    repeatMode: [
      function () { return nativeGet(this, 'repeatMode'); },
      function (v) { nativeSet(this, 'repeatMode', toText(v)); },
    ],
    // The current value: a number; for a color animation, a CSS color string
    animatedValue: [
      function () {
        const v = nativeGet(this, 'animatedValue');
        return v !== null && typeof v === 'object' ? colorText(v.argb) : v;
      },
      undefined,
    ],
    animatedFraction: readOnly('animatedFraction'),
    // Which millisecond playback is at. Writing it jumps there
    currentPlayTime: integerProp('currentPlayTime'),
  });
  defineNativeClass('ValueAnimator', ValueAnimator);

  // Changes a property of any native object by name (Java uses reflection to find setXxx). Java
  // holds the target weakly, so no ownership edge is recorded. When the property name does not
  // exist Java only logs, it does not throw
  class ObjectAnimator extends ValueAnimator {
    constructor(token, kind, target, propertyName, values) {
      super();
      const args = token === kFactory ? [kind, target, propertyName, values] : [];
      constructNative(this, new.target, 'ObjectAnimator', args);
    }

    static ofFloat(target, propertyName, ...values) {
      requireArgs(arguments, 3, 'ofFloat');
      return new ObjectAnimator(kFactory, 'ofFloat', requireNativeObject(target, 'ofFloat'),
                                toText(propertyName), numbers(values, 'ofFloat'));
    }
    static ofInt(target, propertyName, ...values) {
      requireArgs(arguments, 3, 'ofInt');
      return new ObjectAnimator(kFactory, 'ofInt', requireNativeObject(target, 'ofInt'),
                                toText(propertyName), integers(values, 'ofInt'));
    }
    static ofArgb(target, propertyName, ...values) {
      requireArgs(arguments, 3, 'ofArgb');
      return new ObjectAnimator(kFactory, 'ofArgb', requireNativeObject(target, 'ofArgb'),
                                toText(propertyName), colors(values, 'ofArgb'));
    }

    // When another ObjectAnimator is running on the same target and property, cancel it at start.
    // Java has only a setter
    setAutoCancel(cancel) {
      requireArgs(arguments, 1, 'setAutoCancel');
      nativeCall(this, 'setAutoCancel', [Boolean(cancel)]);
    }
  }
  addAccessors(ObjectAnimator.prototype, {
    target: [
      function () { return nativeCallObject(this, 'getTarget', []); },
      function (v) { nativeCall(this, 'setTarget', [requireNativeObject(v, 'target')]); },
    ],
    propertyName: [
      function () { return nativeGet(this, 'propertyName'); },
      function (v) { nativeSet(this, 'propertyName', toText(v)); },
    ],
  });
  defineNativeClass('ObjectAnimator', ObjectAnimator);

  // ---- ViewPropertyAnimator: view.animate() ----

  // Events native actually dispatches. start, end and cancel need native to install the one
  // listener slot; update is installed separately
  const vpaEvents = new Set(['start', 'end', 'cancel', 'update']);

  class ViewPropertyAnimator extends EventTarget {
    constructor() {
      throw new TypeError('Illegal constructor: ViewPropertyAnimator is created by view.animate()');
    }

    // Setters that return themselves: both properties and chainable methods exist
    setDuration(duration) {
      requireArgs(arguments, 1, 'setDuration');
      this.duration = duration;
      return this;
    }
    setStartDelay(delay) {
      requireArgs(arguments, 1, 'setStartDelay');
      this.startDelay = delay;
      return this;
    }
    setInterpolator(interpolator) {
      requireArgs(arguments, 1, 'setInterpolator');
      this.interpolator = interpolator;
      return this;
    }
    // Enables a hardware layer on the view during the animation and disables it at the end
    withLayer() {
      nativeCall(this, 'withLayer', []);
      return this;
    }
    // Starts by itself on the next frame even if this is not called
    start() { nativeCall(this, 'start', []); }
    // Stop at the current value; dispatch cancel, then end
    cancel() { nativeCall(this, 'cancel', []); }

    [kSubscribe](type, on) {
      if (vpaEvents.has(type)) subscribeNative(this, type, on);
    }
  }
  addAccessors(ViewPropertyAnimator.prototype, {
    duration: integerProp('duration'),
    startDelay: integerProp('startDelay'),
    interpolator: [
      function () { return own(this, 'interpolator', nativeCallObject(this, 'getInterpolator', [])); },
      function (v) {
        const i = interpolatorOrNull(v, 'interpolator');
        nativeCall(this, 'setInterpolator', [i]);
        own(this, 'interpolator', i);
      },
    ],
  });
  // Set to a value (alpha), add an amount (alphaBy): one number, returns itself
  const vpaMethodNames = [
    'alpha', 'translationX', 'translationY', 'translationZ', 'x', 'y', 'z',
    'scaleX', 'scaleY', 'rotation', 'rotationX', 'rotationY',
  ];
  const vpaMethods = {};
  for (const base of vpaMethodNames) {
    for (const name of [base, base + 'By']) {
      vpaMethods[name] = {
        [name](value) {
          requireArgs(arguments, 1, name);
          nativeCall(this, name, [toNumber(value, name)]);
          return this;
        },
      }[name];
    }
  }
  addMethods(ViewPropertyAnimator.prototype, vpaMethods);
  defineNativeClass('ViewPropertyAnimator', ViewPropertyAnimator);

  addMethods(View.prototype, {
    // The same view always gives the same one. The view holds it
    animate() {
      return own(this, 'animator', nativeCallObject(this, 'animate', []));
    },
  });

  // ---- requestAnimationFrame ----

  // Frame clock: an internal class not attached to the global object; its wrapper is held here
  class NacreFrameClock extends EventTarget {
    constructor() {
      throw new TypeError('Illegal constructor');
    }
    // This file manages the subscription itself, without telling native through addEventListener
    [kSubscribe]() {}
  }
  defineNativeClass('NacreFrameClock', NacreFrameClock);
  delete globalThis.NacreFrameClock;
  const clock = nativeClassObject('@animation', 'frameClock');

  // The difference between native timestamps (milliseconds of System.nanoTime) and
  // performance.now(). Both are the same monotonic clock (libc++'s steady_clock and System.nanoTime
  // are both CLOCK_MONOTONIC), so the difference is fixed
  const before = native.now();
  const nativeNow = nativeClassCallValue('@animation', 'now', []);
  const offset = nativeNow - (before + native.now()) / 2;

  let callbacks = new Map();  // id → callback, in request order
  let current = null;         // this frame's batch (ones canceled meanwhile are skipped too)
  let nextHandle = 1;

  clock.addEventListener('frame', (e) => {
    const time = e.detail - offset;
    current = callbacks;
    callbacks = new Map();
    for (const [handle, callback] of current) {
      if (!current.has(handle)) continue;
      try {
        callback(time);
      } catch (err) {
        // One callback throwing does not affect the others; it is reported as an uncaught exception
        // (same as timers)
        native.reportError(err);
      }
    }
    current = null;
    // Requests made inside a callback go to the next frame
    if (callbacks.size > 0) nativeCall(clock, 'request', []);
  });

  define(globalThis, 'requestAnimationFrame', function requestAnimationFrame(callback) {
    if (arguments.length < 1) {
      throw new TypeError("Failed to execute 'requestAnimationFrame': 1 argument required, but only 0 present.");
    }
    if (typeof callback !== 'function') {
      throw new TypeError("Failed to execute 'requestAnimationFrame': parameter 1 is not of type 'Function'.");
    }
    const handle = nextHandle++;
    if (callbacks.size === 0) nativeCall(clock, 'request', []);
    callbacks.set(handle, callback);
    return handle;
  });

  // Unknown ids are silently ignored, same as the Web
  define(globalThis, 'cancelAnimationFrame', function cancelAnimationFrame(handle) {
    const h = Number(handle);
    callbacks.delete(h);
    if (current !== null) current.delete(h);
  });

  // ---- Duration scale changed: animatordurationscalechange on application ----

  clock.addEventListener('durationscalechange', () => {
    ctx.application.dispatchEvent(new Event('animatordurationscalechange'));
  });
  // Chained after application's existing subscription
  const appProto = ctx.Application.prototype;
  const appSubscribe = appProto[kSubscribe];
  addMethods(appProto, {
    [kSubscribe](type, on) {
      if (type === 'animatordurationscalechange') subscribeNative(clock, 'durationscalechange', on);
      else appSubscribe.call(this, type, on);
    },
  });
})
