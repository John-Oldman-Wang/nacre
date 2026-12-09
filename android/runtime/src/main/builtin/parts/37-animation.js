// Animation: interpolators (the BaseInterpolator family), Animator / ValueAnimator /
// ObjectAnimator, view.animate(); the global requestAnimationFrame / cancelAnimationFrame; the
// system animation duration scale (application.animatorDurationScale and the
// animatordurationscalechange event).
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Following the general rules for binding classes:
//
// - Interpolators are native classes, independent of activities, and create their native object at
//   new. Optional parameters are options (new AccelerateInterpolator({ factor })); they cannot be
//   changed once created and have no readable members (same as Java).
// - ValueAnimator / ObjectAnimator are also independent of activities and create their native
//   object at new. They are created with options; settings (values, duration, startDelay,
//   interpolator, repeatCount, repeatMode…) are states that read back what was written;
//   animatedValue, animatedFraction, currentPlayTime, isRunning, isStarted, isPaused read native.
//   They are reused, so ending is an event (as in AnimatorListener: start, end, cancel, repeat,
//   pause, resume, update; when canceled, cancel comes first, then end).
// - ObjectAnimator only accepts properties registered by the runtime (it needs the unit to convert
//   dp), and its target is a view; the target must be attached at start() (an action).
// - view.animate(to, options) returns Promise<boolean>: resolves true when it completes, false when
//   interrupted. There is no ViewPropertyAnimator class.
// - View properties changed by animations are states the system also changes (registered with read,
//   see 30-appearance.js and 36-scroll.js): read native while attached. When an animation ends, the
//   JS value is brought in line: the end value if it completed, native's value at that moment if
//   interrupted. When a view leaves the activity, all its animations are canceled.
// - Lengths are dp, durations milliseconds, angles degrees; an infinite count is Infinity.
//
// The native side is AnimationDomain.kt in android/runtime.
(function (ctx) {
  'use strict';

  const {
    EventTarget,
    Event,
    IGNORE,
    addEventListenerOn,
    aClassName,
    attachedNative,
    constructNative,
    define,
    defineNativeClass,
    defineViewState,
    describeValue,
    dispatchEventOn,
    enumArgument,
    enumProperty,
    kHandle,
    kSubscribe,
    kView,
    native,
    nativeCall,
    nativeCallAsync,
    nativeClassCallValue,
    nativeClassNames,
    nativeClassObject,
    nativeGet,
    nativeSet,
    nearestNative,
    notAttached,
    pageOf,
    parseColor,
    colorText,
    px,
    pxFloat,
    removeEventListenerOn,
    subscribeNative,
    toText,
  } = ctx;
  const { View } = globalThis;

  // ---- Argument conversion (per Web IDL) ----

  function requireArgs(args, count, what) {
    if (args.length < count) {
      throw new TypeError("Failed to execute '" + what + "': " + count + ' argument' +
                          (count > 1 ? 's' : '') + ' required, but only ' + args.length + ' present.');
    }
  }
  function toNumber(v, what) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(what + ': expected a finite number, got ' + describeValue(v));
    return n;
  }
  function nonNegative(v, what) {
    const n = toNumber(v, what);
    if (n < 0) throw new RangeError(what + ': expected a number not less than 0, got ' + n);
    return n;
  }
  function unit(v, what) {
    const n = toNumber(v, what);
    if (n < 0 || n > 1) throw new RangeError(what + ': expected a number between 0 and 1, got ' + n);
    return n;
  }
  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  // options: undefined and null are empty; anything else that is not an object throws TypeError
  function dictionary(v, where, param = 1) {
    if (v == null) return {};
    if (!isObject(v)) throw new TypeError(where + ': parameter ' + param + " is not of type 'object'.");
    return v;
  }
  function required(dict, key, where) {
    const v = dict[key];
    if (v === undefined) throw new TypeError(where + ': required member ' + key + ' is undefined.');
    return v;
  }
  function toSequence(v, what) {
    if (v === null || typeof v !== 'object' || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': expected an array, got ' + describeValue(v));
    }
    return Array.from(v);
  }
  // The native class nearest to v's class on the prototype chain is a subclass of Cls, and a native
  // object was actually created
  function requireNativeInstance(v, Cls, what) {
    if (!(v instanceof Cls) || v[kHandle] === undefined) {
      throw new TypeError(what + ': expected ' + aClassName(Cls) + ', got ' + describeValue(v));
    }
    return v;
  }
  const isView = (v) => v instanceof View && v[kView] !== undefined;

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

  // Optional parameters are options: keys are [name, default], passed to the native constructor in
  // this order
  function defineInterpolator(name, keys) {
    const cls = {
      [name]: class extends BaseInterpolator {
        constructor(options) {
          super();
          const where = "Failed to construct '" + name + "'";
          const o = dictionary(options, where);
          const values = keys.map(([key, initial]) => (o[key] === undefined ? initial : toNumber(o[key], where)));
          constructNative(this, new.target, name, values);
        }
      },
    }[name];
    defineNativeClass(name, cls);
    return cls;
  }
  defineInterpolator('LinearInterpolator', []);
  // factor: larger is steeper, default 1 (t²)
  defineInterpolator('AccelerateInterpolator', [['factor', 1]]);
  defineInterpolator('DecelerateInterpolator', [['factor', 1]]);
  defineInterpolator('AccelerateDecelerateInterpolator', []);
  // tension: how far it goes back (past the end), default 2
  defineInterpolator('AnticipateInterpolator', [['tension', 2]]);
  defineInterpolator('OvershootInterpolator', [['tension', 2]]);
  // extraTension: default 1.5
  defineInterpolator('AnticipateOvershootInterpolator', [['tension', 2], ['extraTension', 1.5]]);
  defineInterpolator('BounceInterpolator', []);

  // How many cycles, required (a single parameter, so no options)
  class CycleInterpolator extends BaseInterpolator {
    constructor(cycles) {
      super();
      const where = "Failed to construct 'CycleInterpolator'";
      if (arguments.length < 1) throw new TypeError(where + ': 1 argument required, but only 0 present.');
      constructNative(this, new.target, 'CycleInterpolator', [toNumber(cycles, where)]);
    }
  }
  defineNativeClass('CycleInterpolator', CycleInterpolator);

  // A cubic Bézier curve, same as CSS cubic-bezier: x must be within 0–1 (otherwise the curve may
  // loop back, and Java throws), y is unrestricted
  class PathInterpolator extends BaseInterpolator {
    constructor(options) {
      super();
      const where = "Failed to construct 'PathInterpolator'";
      if (arguments.length < 1) throw new TypeError(where + ': 1 argument required, but only 0 present.');
      if (!isObject(options)) throw new TypeError(where + ": parameter 1 is not of type 'object'.");
      const x1 = unit(required(options, 'x1', where), where + ': x1');
      const y1 = toNumber(required(options, 'y1', where), where + ': y1');
      const x2 = unit(required(options, 'x2', where), where + ': x2');
      const y2 = toNumber(required(options, 'y2', where), where + ': y2');
      constructNative(this, new.target, 'PathInterpolator', [x1, y1, x2, y2]);
    }
  }
  defineNativeClass('PathInterpolator', PathInterpolator);

  const interpolatorOrNull = (v, what) => (v == null ? null : requireNativeInstance(v, BaseInterpolator, what));

  // ---- Properties ObjectAnimator accepts: name → unit, how to check the value ----
  //
  // The name is the name of the state on the view, which is also the Java property name (native
  // finds setXxx by reflection). dp values are converted to pixels at start() with the density of
  // the target's activity; scrollX / scrollY take integers in Java
  const animatable = new Map([
    ['alpha', { units: null, convert: unit, int: false }],
    ['translationX', { units: 'dp', convert: toNumber, int: false }],
    ['translationY', { units: 'dp', convert: toNumber, int: false }],
    ['translationZ', { units: 'dp', convert: toNumber, int: false }],
    ['scaleX', { units: null, convert: toNumber, int: false }],
    ['scaleY', { units: null, convert: toNumber, int: false }],
    ['rotation', { units: null, convert: toNumber, int: false }],
    ['rotationX', { units: null, convert: toNumber, int: false }],
    ['rotationY', { units: null, convert: toNumber, int: false }],
    ['elevation', { units: 'dp', convert: toNumber, int: false }],
    ['scrollX', { units: 'dp', convert: toNumber, int: true }],
    ['scrollY', { units: 'dp', convert: toNumber, int: true }],
  ]);
  const animatableNames = [...animatable.keys()];
  function propertyMessage(what, name) {
    return what + ' has no value ' + JSON.stringify(name) + '; expected one of: ' + animatableNames.join(' / ');
  }

  // The setter of that state on the view (not the one a subclass may override)
  function writeViewState(view, name, value) {
    Object.getOwnPropertyDescriptor(View.prototype, name).set.call(view, value);
  }
  function readViewState(view, name) {
    return Object.getOwnPropertyDescriptor(View.prototype, name).get.call(view);
  }

  // ---- When a view leaves the activity, all its animations are canceled ----
  //
  // A private view state (its name is a Symbol) hooks into 10-view.js's release, which is called
  // when the view is detached or the activity destroyed. It is only written on views that have had
  // an animation (only written states get release)
  const kAnimated = Symbol('animated');
  const viewAnimations = new WeakMap();  // view -> Set(functions that cancel its animations)
  defineViewState(View, kAnimated, {
    order: 10000,
    initial: false,
    convert: (v) => v,
    apply: () => {},
    release: (view) => {
      const set = viewAnimations.get(view);
      if (set === undefined) return;
      for (const cancel of [...set]) cancel();
    },
  });
  const animatedState = Object.getOwnPropertyDescriptor(View.prototype, kAnimated);
  function track(view, cancel) {
    if (animatedState.get.call(view) !== true) animatedState.set.call(view, true);
    let set = viewAnimations.get(view);
    if (set === undefined) viewAnimations.set(view, (set = new Set()));
    set.add(cancel);
    return () => set.delete(cancel);
  }

  // ---- Animator / ValueAnimator / ObjectAnimator ----

  // Running animators: Java's animation scheduler holds them, and JS also holds their wrappers
  // until end. Otherwise an animator JS keeps no variable for could have its wrapper collected
  // mid-run, taking its listeners with it
  const running = new Set();
  const releaseRunning = (e) => {
    if (playingAgain(e.target)) return;
    running.delete(e.target);
  };
  // end is dispatched on the next turn: by the time it reaches JS, native may already have started
  // the next run (a.end(); a.start()). That end belongs to the previous run and is still dispatched
  // to listeners, while the runtime's own cleanup (releasing the wrapper, syncing the target's
  // value, removing the registration for cancel-on-leaving-activity) is left to the next run's end
  const playingAgain = (animator) => nativeGet(animator, 'isStarted') === true;
  function hold(animator) {
    running.add(animator);
    addEventListenerOn(animator, 'end', releaseRunning);
  }

  // Only update needs to be reported to native (once per frame, installed only when someone
  // subscribes); native always dispatches the others
  const kState = Symbol('animator');

  class Animator extends EventTarget {
    constructor() {
      super();
      if (nearestNative(new.target) === Animator) {
        throw new TypeError('Illegal constructor: Animator is abstract and cannot be constructed; ' +
                            'use ValueAnimator or ObjectAnimator');
      }
    }

    start() { this[kPrepare]('start'); hold(this); nativeCall(this, 'start', []); }
    // Stop at the current value; dispatch cancel, then end
    cancel() { nativeCall(this, 'cancel', []); }
    // Jump to the end; dispatch end
    end() { this[kPrepare]('end'); hold(this); nativeCall(this, 'end', []); }
    pause() { nativeCall(this, 'pause', []); }
    resume() { nativeCall(this, 'resume', []); }

    [kSubscribe](type, on) {
      if (type === 'update') subscribeNative(this, type, on);
    }
  }
  defineNativeClass('Animator', Animator);
  // What a subclass does before playing (ObjectAnimator: check the target is attached, hand the
  // target and values to native)
  const kPrepare = Symbol('prepare');
  Animator.prototype[kPrepare] = function () {};

  // Setting-type states: stored in JS and read back as written, set on native on the spot
  // when written
  //   convert (v, what, animator, inConstructor) => the value to store; a misspelled name in a
  //           property position returns IGNORE
  //   apply   (animator, value) => sets it on native
  function defineAnimatorState(Cls, name, spec) {
    Object.defineProperty(Cls.prototype, name, {
      get() {
        const st = this == null ? undefined : this[kState];
        if (st === undefined) throw new TypeError(name + ': Illegal invocation');
        return st.has(name) ? st.get(name) : spec.initial;
      },
      set(v) {
        const st = this == null ? undefined : this[kState];
        if (st === undefined) throw new TypeError(name + ': Illegal invocation');
        const value = spec.convert(v, name, this, false);
        if (value === IGNORE) return;
        spec.apply(this, value);
        st.set(name, value);
      },
      enumerable: false,
      configurable: true,
    });
    return spec;
  }

  // values: a list of numbers, or a list of CSS color strings (a color animation); at least one.
  // Reads back frozen
  function convertValues(v, what, animator, inConstructor) {
    const list = toSequence(v, what);
    if (list.length < 1) throw new RangeError(what + ': at least 1 value is required, got 0');
    const strings = list.filter((item) => typeof item === 'string').length;
    if (strings > 0 && strings < list.length) {
      throw new TypeError(what + ': values must be all numbers or all colors');
    }
    if (strings === 0) return Object.freeze(list.map((item) => toNumber(item, what)));
    for (const text of list) {
      if (parseColor(text) !== null) continue;
      const message = what + ': ' + JSON.stringify(text) + ' is not a valid color';
      if (inConstructor) throw new TypeError(message);
      console.warn('[Nacre] ' + message + ', ignored');
      return IGNORE;
    }
    return Object.freeze(list.slice());
  }
  const isColors = (values) => typeof values[0] === 'string';

  const animatorStates = {
    values: {
      initial: null,
      convert: convertValues,
      apply: (a, value) => {
        if (a[kIsObjectAnimator]) return;  // ObjectAnimator passes values at start(), using the activity's density
        if (isColors(value)) nativeCall(a, '@values', ['argb', value.map((c) => parseColor(c))]);
        else nativeCall(a, '@values', ['float', value]);
      },
    },
    duration: {
      initial: 300,
      convert: nonNegative,
      apply: (a, value) => nativeSet(a, 'duration', Math.round(value)),
    },
    startDelay: {
      initial: 0,
      convert: nonNegative,
      apply: (a, value) => nativeSet(a, 'startDelay', Math.round(value)),
    },
    // null is Android's default curve (accelerate, then decelerate)
    interpolator: {
      initial: null,
      convert: (v, what) => interpolatorOrNull(v, what),
      apply: (a, value) => nativeCall(a, 'setInterpolator', [value]),
    },
    // A count (truncated toward zero), or Infinity
    repeatCount: {
      initial: 0,
      convert: (v, what) => {
        const n = Number(v);
        if (Number.isNaN(n) || n === -Infinity) throw new TypeError(what + ': expected a number, got ' + describeValue(v));
        const count = n === Infinity ? n : Math.trunc(n);
        if (count < 0) throw new RangeError(what + ': expected a number not less than 0, got ' + n);
        return count;
      },
      apply: (a, value) => nativeSet(a, 'repeatCount', value === Infinity ? -1 : value),
    },
    repeatMode: {
      initial: 'restart',
      convert: (v, what, a, inConstructor) =>
        (inConstructor ? enumArgument('repeatMode', v, what) : enumProperty('repeatMode', v, what)),
      apply: (a, value) => nativeSet(a, 'repeatMode', value),
    },
  };

  const kIsObjectAnimator = Symbol('objectAnimator');

  class ValueAnimator extends Animator {
    // options: { values (required), duration, startDelay, interpolator, repeatCount, repeatMode }
    constructor(options) {
      super();
      const name = nativeClassNames.get(nearestNative(new.target));
      const where = "Failed to construct '" + name + "'";
      if (arguments.length < 1) throw new TypeError(where + ': 1 argument required, but only 0 present.');
      if (!isObject(options)) throw new TypeError(where + ": parameter 1 is not of type 'object'.");
      // Check everything first, then create the native object and set it up
      const pending = [];
      for (const [key, spec] of Object.entries(animatorStates)) {
        const v = key === 'values' ? required(options, 'values', where) : options[key];
        if (v === undefined) continue;
        pending.push([key, spec.convert(v, where + ': ' + key, this, true)]);
      }
      Object.defineProperty(this, kState, { value: new Map() });
      constructNative(this, new.target, name, []);
      for (const [key, value] of pending) {
        animatorStates[key].apply(this, value);
        this[kState].set(key, value);
      }
    }

    // Play backward to the start
    reverse() { this[kPrepare]('reverse'); hold(this); nativeCall(this, 'reverse', []); }

    // The current value: a number; for a color animation, a CSS color string; null if not
    // computed yet
    get animatedValue() {
      const v = nativeGet(this, 'animatedValue');
      if (v !== null && typeof v === 'object') return colorText(v.argb);
      return v;
    }
    // Progress after interpolation
    get animatedFraction() { return nativeGet(this, 'animatedFraction'); }
    // Which millisecond it is at (excluding delay). Writing it jumps to that moment
    get currentPlayTime() { return nativeGet(this, 'currentPlayTime'); }
    set currentPlayTime(v) {
      const ms = nonNegative(v, 'currentPlayTime');
      this[kPrepare]('currentPlayTime');
      nativeSet(this, 'currentPlayTime', Math.round(ms));
    }
    get isRunning() { return nativeGet(this, 'isRunning'); }
    get isStarted() { return nativeGet(this, 'isStarted'); }
    get isPaused() { return nativeGet(this, 'isPaused'); }
  }
  for (const [key, spec] of Object.entries(animatorStates)) defineAnimatorState(ValueAnimator, key, spec);
  defineNativeClass('ValueAnimator', ValueAnimator);

  // Changes one property of one view; the target must be attached when playing starts. Java's
  // ObjectAnimator holds its target strongly: the target is set on native before each start
  // (@configure), and native releases it when a run ends or the target leaves its activity;
  // otherwise holding the animator in JS would hold the target's activity
  class ObjectAnimator extends ValueAnimator {
    // options: those of ValueAnimator, plus target (a view), propertyName (a registered property
    // name), autoCancel; values only accepts numbers, in that property's unit (lengths in dp)
    constructor(options) {
      super(options);
      const where = "Failed to construct 'ObjectAnimator'";
      const target = required(options, 'target', where);
      if (!isView(target)) throw new TypeError(where + ': target: expected a View, got ' + describeValue(target));
      const propertyName = toText(required(options, 'propertyName', where));
      if (!animatable.has(propertyName)) throw new TypeError(propertyMessage(where + ': propertyName', propertyName));
      checkValues(this[kState].get('values'), propertyName, where + ': values');
      this[kState].set('target', target);
      this[kState].set('propertyName', propertyName);
      if (options.autoCancel !== undefined) this.autoCancel = options.autoCancel;
      // Whether it completes or is canceled, sync the JS value of that property on the target
      addEventListenerOn(this, 'end', syncTarget);
    }
  }
  Object.defineProperty(ObjectAnimator.prototype, kIsObjectAnimator, { value: true });
  // Values must fit the property's range (alpha is 0–1); colors are not accepted
  function checkValues(values, propertyName, what) {
    if (isColors(values)) throw new TypeError(what + ': ' + propertyName + ' takes numbers, not colors');
    const { convert } = animatable.get(propertyName);
    for (const v of values) convert(v, what);
  }
  defineAnimatorState(ObjectAnimator, 'target', {
    initial: null,
    convert: (v, what) => {
      if (!isView(v)) throw new TypeError(what + ': expected a View, got ' + describeValue(v));
      return v;
    },
    apply: () => {},  // handed to native when playing starts
  });
  defineAnimatorState(ObjectAnimator, 'propertyName', {
    initial: null,
    convert: (v, what) => {
      const name = toText(v);
      if (animatable.has(name)) return name;
      console.warn('[Nacre] ' + propertyMessage(what, name) + ', ignored');
      return IGNORE;
    },
    apply: () => {},
  });
  // When another ObjectAnimator is running on the same target and property, cancel it at start
  defineAnimatorState(ObjectAnimator, 'autoCancel', {
    initial: false,
    convert: (v) => Boolean(v),
    apply: (a, value) => nativeSet(a, 'autoCancel', value),
  });
  // values only accepts numbers (replacing ValueAnimator's)
  {
    const base = Object.getOwnPropertyDescriptor(ValueAnimator.prototype, 'values');
    Object.defineProperty(ObjectAnimator.prototype, 'values', {
      get: base.get,
      set(v) {
        const values = convertValues(v, 'values', this, false);
        if (values === IGNORE) return;
        checkValues(values, this[kState].get('propertyName'), 'values');
        this[kState].set('values', values);
      },
      enumerable: false,
      configurable: true,
    });
  }
  defineNativeClass('ObjectAnimator', ObjectAnimator);

  // Before playing: the target must be attached (an action; throws InvalidStateError while free);
  // the values are handed to native with the density of its activity
  const configured = new WeakMap();  // animator -> { view, density, units, untrack }
  ObjectAnimator.prototype[kPrepare] = function (what) {
    const st = this[kState];
    const view = st.get('target');
    const standIn = attachedNative(view);
    if (standIn === null) throw notAttached(what);
    const name = st.get('propertyName');
    const spec = animatable.get(name);
    checkValues(st.get('values'), name, what);
    const page = pageOf(view.activity);
    const values = st.get('values').map((v) => (spec.units !== 'dp' ? v : spec.int ? px(page, v) : pxFloat(page, v)));
    nativeCall(this, '@configure', [standIn, name, spec.int ? 'int' : 'float', values]);
    const old = configured.get(this);
    if (old !== undefined) old.untrack();
    // When the target leaves the activity, cancel this run and have native release the target (also
    // when only currentPlayTime was moved); unregister at end
    const untrack = track(view, () => { nativeCall(this, '@release', []); });
    configured.set(this, { view, page, spec, name, untrack });
  };
  // Convert the animatedValue that is read back to the property's unit
  {
    const base = Object.getOwnPropertyDescriptor(ValueAnimator.prototype, 'animatedValue');
    Object.defineProperty(ObjectAnimator.prototype, 'animatedValue', {
      get() {
        const v = base.get.call(this);
        const c = configured.get(this);
        return c === undefined || typeof v !== 'number' || c.spec.units !== 'dp' ? v : v / c.page.density;
      },
      enumerable: false,
      configurable: true,
    });
  }

  // A run ended (completed, canceled, or the target left the activity): sync the JS value of that
  // property on the target. If native's value is one of values (matching as a float, in pixels),
  // record that exact value; otherwise record native's value converted back
  function syncTarget(e) {
    const animator = e.target;
    const c = configured.get(animator);
    if (c === undefined || playingAgain(animator)) return;
    c.untrack();
    const view = c.view;
    if (attachedNative(view) === null) return;  // already read back when it left the activity
    const current = readViewState(view, c.name);
    const page = pageOf(view.activity);
    const toNative = (v) => (c.spec.units !== 'dp' ? v : c.spec.int ? px(page, v) : pxFloat(page, v));
    const nativeOf = (v) => (c.spec.int ? toNative(v) : Math.fround(toNative(v)));
    const exact = animator[kState].get('values').find((v) => nativeOf(v) === nativeOf(current));
    writeViewState(view, c.name, exact !== undefined ? exact : current);
  }

  // ---- view.animate(to, options) ----
  //
  // to: the target values (alpha, translationX/Y/Z, scaleX/Y, rotation/X/Y; lengths in dp).
  // options: duration (default 300), delay (default 0), interpolator (null is the default
  // accelerate-then-decelerate), signal. On the same property a later animation takes over from an
  // earlier one: an animation whose properties have all been taken over counts as interrupted
  // (resolves false); one only partly taken over keeps running the rest
  const viewAnimatable = ['alpha', 'translationX', 'translationY', 'translationZ', 'scaleX', 'scaleY',
                          'rotation', 'rotationX', 'rotationY'];
  const owners = new WeakMap();  // view -> Map(property name -> animation id)
  let nextAnimation = 1;

  function animateView(view, to, options) {
    const where = "Failed to execute 'animate' on 'View'";
    if (!isObject(to)) throw new TypeError(where + ": parameter 1 is not of type 'object'.");
    const props = [];
    for (const name of viewAnimatable) {
      const v = to[name];
      if (v === undefined) continue;
      props.push([name, animatable.get(name).convert(v, where + ': ' + name)]);
    }
    const o = dictionary(options, where, 2);
    const duration = o.duration === undefined ? 300 : nonNegative(o.duration, where + ': duration');
    const delay = o.delay === undefined ? 0 : nonNegative(o.delay, where + ': delay');
    const interpolator = interpolatorOrNull(o.interpolator, where + ': interpolator');
    const signal = o.signal === undefined ? undefined : o.signal;
    if (signal !== undefined && !(signal instanceof globalThis.AbortSignal)) {
      throw new TypeError(where + ': signal: expected an AbortSignal, got ' + describeValue(signal));
    }
    const standIn = attachedNative(view);
    if (standIn === null) throw notAttached('animate');
    if (signal !== undefined && signal.aborted) return Promise.resolve(false);
    if (props.length === 0) return Promise.resolve(true);

    const id = nextAnimation++;
    const page = pageOf(view.activity);
    let mine = owners.get(view);
    if (mine === undefined) owners.set(view, (mine = new Map()));
    for (const [name] of props) mine.set(name, id);
    const cancel = () => { nativeClassCallValue('@animation', 'cancelViewAnimation', [id]); };
    const untrack = track(view, cancel);
    if (signal !== undefined) addEventListenerOn(signal, 'abort', cancel, { once: true });
    const values = props.map(([name, v]) => (animatable.get(name).units === 'dp' ? pxFloat(page, v) : v));
    const cleanup = () => {
      untrack();
      if (signal !== undefined) removeEventListenerOn(signal, 'abort', cancel);
    };
    return nativeCallAsync(standIn, '@animate', [id, props.map(([name]) => name), values,
                                                 Math.round(duration), Math.round(delay), interpolator])
      .then((finished) => {
        cleanup();
        // Properties still owned by this run: sync to the end value when the curve finishes at 1
        // (matching target exactly rather than float-rounded); when interrupted or using a curve
        // whose endpoint is not 1 (such as CycleInterpolator), sync to native's actual value
        const attached = attachedNative(view) !== null;
        const endsAtOne = finished && (interpolator === null || Math.abs(interpolator.getInterpolation(1) - 1) < 1e-4);
        for (const [name, target] of props) {
          if (mine.get(name) !== id) continue;
          mine.delete(name);
          if (endsAtOne) {
            writeViewState(view, name, target);
          } else if (attached) {
            let value = readViewState(view, name);
            if (name === 'alpha') value = Math.min(1, Math.max(0, value));
            writeViewState(view, name, value);
          }
        }
        return finished;
      }, (err) => {
        cleanup();
        for (const [name] of props) if (mine.get(name) === id) mine.delete(name);
        throw err;
      });
  }
  define(View.prototype, 'animate', function animate(to, options) {
    try {
      if (arguments.length < 1) requireArgs(arguments, 1, 'animate');
      return animateView(this, to, options);
    } catch (err) {
      return Promise.reject(err);
    }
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

  addEventListenerOn(clock, 'frame', (e) => {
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

  // ---- Duration scale: application.animatorDurationScale, animatordurationscalechange ----
  //
  // A system setting ("Animator duration scale" in developer options, "Remove animations" in
  // accessibility). 0 means animations end as soon as they start. Read-only; each read asks native
  const appProto = ctx.Application.prototype;
  Object.defineProperty(appProto, 'animatorDurationScale', {
    get() { return nativeClassCallValue('@animation', 'durationScale', []); },
    enumerable: false,
    configurable: true,
  });
  addEventListenerOn(clock, 'durationscalechange', () => {
    dispatchEventOn(ctx.application, new Event('animatordurationscalechange'));
  });
  // Chained after application's existing subscription
  const appSubscribe = appProto[kSubscribe];
  Object.defineProperty(appProto, kSubscribe, {
    value(type, on) {
      if (type === 'animatordurationscalechange') subscribeNative(clock, 'durationscalechange', on);
      else appSubscribe.call(this, type, on);
    },
    writable: true,
    enumerable: false,
    configurable: true,
  });
})
