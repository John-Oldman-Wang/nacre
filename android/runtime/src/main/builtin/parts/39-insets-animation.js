// Insets that follow the keyboard animation frame by frame: windowinsetsanimationprepare,
// windowinsetsanimationstart, windowinsetsanimationprogress and windowinsetsanimationend
// on the activity, with the WindowInsetsAnimation they carry; and whether the system
// pushes the window when the keyboard appears (activity.softInputAdjust). The native side
// is in WindowInsetsDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Members are added to the existing Activity (10-view.js), without changing
// that file.
//
// Java's WindowInsetsAnimation.Callback is installed on views and passes modified insets down the
// subtree through a dispatch mode and return values: that distributes insets within the native
// view tree. Our tree is in JS and JS distributes them itself, so only four events are provided,
// on the activity.
//
// All four are dispatched synchronously and are not cancelable: at that moment the system is doing
// something JS has to follow (the keyboard animation), and view properties changed in listeners are
// drawn in the same frame as the keyboard. windowinsetschange is also dispatched synchronously, and
// when the animation starts the system first dispatches the final insets once: the order is
// prepare, windowinsetschange (already the final values), start, progress × n, end. Once JS
// receives prepare it knows the insets this time are driven by the animation, and does not move
// according to windowinsetschange yet. Native dispatches the internal event @windowinsetsanimation
// (a CustomEvent whose detail holds phase and data); here it is turned into the public events: ids
// are mapped to the same animation object, and the insets are built as WindowInsets.
(function (ctx) {
  'use strict';

  const {
    Activity,
    Event,
    IGNORE,
    addEventListenerOn,
    define,
    defineEventClass,
    describeValue,
    dispatchEventOn,
    enumProperty,
    isDestroyed,
    kSubscribe,
    makeInsets,
    makeWindowInsets,
    nativeGet,
    nativeSet,
    onActivityRelease,
    removeEventListenerOn,
    subscribeNative,
  } = ctx;

  const kToken = Symbol('windowInsetsAnimation');
  // Before each dispatch, write this moment's fraction, interpolatedFraction and alpha into the
  // animation object (only here can the private fields be written)
  let update = null;

  // At start, write the bounds into the animation object (once only)
  let setBounds = null;

  // One insets animation (keyboard showing or hiding). Provided by the system: cannot be new'ed.
  // The same animation is always the same object; types and duration are fixed; lowerBound and
  // upperBound are settled at start and are null before that (at prepare the system has not given
  // them yet); fraction, interpolatedFraction and alpha are the values from the latest dispatch.
  // Fields are read-only. Names follow android.view.WindowInsetsAnimation
  class WindowInsetsAnimation {
    #types; #duration; #lowerBound = null; #upperBound = null;
    #fraction = 0; #interpolatedFraction = 0; #alpha = 1;
    constructor(token, raw) {
      if (token !== kToken) throw new TypeError('Illegal constructor: WindowInsetsAnimation is given by the system');
      this.#types = Object.freeze(raw.types.slice());
      this.#duration = raw.duration;
      update(this, raw);
    }
    // Which inset types are animating: WindowInsets.Type names ('ime', 'statusBars'…)
    get types() { return this.#types; }
    // Duration, milliseconds; null when it follows a finger and has no fixed length (say, hiding
    // the keyboard with the back gesture)
    get duration() { return this.#duration; }
    // The minimum and maximum these inset types reach during the animation (dp): for the keyboard,
    // 0 and the keyboard's height
    get lowerBound() { return this.#lowerBound; }
    get upperBound() { return this.#upperBound; }
    // How far along it is, 0 to 1: fraction by time, interpolatedFraction by the system's curve
    get fraction() { return this.#fraction; }
    get interpolatedFraction() { return this.#interpolatedFraction; }
    // The opacity of these inset types (such as the keyboard) at this moment, 0 to 1
    get alpha() { return this.#alpha; }
    static {
      setBounds = (animation, raw) => {
        if (animation.#lowerBound !== null) return;
        animation.#lowerBound = makeInsets(...raw.lowerBound);
        animation.#upperBound = makeInsets(...raw.upperBound);
      };
      update = (animation, raw) => {
        animation.#fraction = raw.fraction;
        animation.#interpolatedFraction = raw.interpolatedFraction;
        animation.#alpha = raw.alpha;
      };
    }
  }
  define(globalThis, 'WindowInsetsAnimation', WindowInsetsAnimation);

  // prepare, start and end carry this animation; progress carries this frame's insets (seven types,
  // dp) and the animations currently running
  const WindowInsetsAnimationEvent = defineEventClass('WindowInsetsAnimationEvent', Event, {
    animation: ['WindowInsetsAnimation?', null],
  });
  const WindowInsetsAnimationProgressEvent = defineEventClass('WindowInsetsAnimationProgressEvent', Event, {
    windowInsets: ['WindowInsets?', null],
    animations: [(v, what) => {
      if (v === null || typeof v !== 'object' || typeof v[Symbol.iterator] !== 'function') {
        throw new TypeError(what + ' must be an array, got ' + describeValue(v));
      }
      const list = Array.from(v);
      for (let i = 0; i < list.length; i++) {
        if (!(list[i] instanceof WindowInsetsAnimation)) {
          throw new TypeError(what + '[' + i + '] must be a WindowInsetsAnimation, got ' + describeValue(list[i]));
        }
      }
      return Object.freeze(list);
    }, () => Object.freeze([])],
  });

  const PREPARE = 'windowinsetsanimationprepare';
  const START = 'windowinsetsanimationstart';
  const PROGRESS = 'windowinsetsanimationprogress';
  const END = 'windowinsetsanimationend';
  const publicTypes = new Set([PREPARE, START, PROGRESS, END]);
  const INTERNAL = '@windowinsetsanimation';

  // Per activity: which public events are subscribed, and the running animations (native id
  // → object)
  const records = new WeakMap();

  // Native internal event → public event. this is the activity
  function relay(e) {
    const rec = records.get(this);
    if (rec === undefined) return;
    const d = e.detail;
    if (d.phase === 'prepare') {
      const animation = new WindowInsetsAnimation(kToken, d.animation);
      rec.running.set(d.animation.id, animation);
      dispatchEventOn(this, new WindowInsetsAnimationEvent(PREPARE, { animation }));
    } else if (d.phase === 'start') {
      // Usually created at prepare already; for subscriptions made after prepare, create it here
      let animation = rec.running.get(d.animation.id);
      if (animation === undefined) {
        animation = new WindowInsetsAnimation(kToken, d.animation);
        rec.running.set(d.animation.id, animation);
      }
      setBounds(animation, d.animation);
      update(animation, d.animation);
      dispatchEventOn(this, new WindowInsetsAnimationEvent(START, { animation }));
    } else if (d.phase === 'progress') {
      const animations = [];
      for (const raw of d.animations) {
        const animation = rec.running.get(raw.id);
        if (animation === undefined) continue;
        update(animation, raw);
        animations.push(animation);
      }
      dispatchEventOn(this, new WindowInsetsAnimationProgressEvent(PROGRESS, {
        windowInsets: makeWindowInsets(d.windowInsets),
        animations,
      }));
    } else if (d.phase === 'end') {
      const animation = rec.running.get(d.animation.id);
      if (animation === undefined) return;
      rec.running.delete(d.animation.id);
      update(animation, d.animation);
      dispatchEventOn(this, new WindowInsetsAnimationEvent(END, { animation }));
    }
  }

  // When any of the four public events has a subscriber, attach relay to the internal event and
  // native installs its callback; when none do, remove it
  const baseSubscribe = Activity.prototype[kSubscribe];
  Activity.prototype[kSubscribe] = function (type, on) {
    if (type === INTERNAL) {
      // Native has already let go of a destroyed activity; do not notify native any more
      if (!isDestroyed(this)) subscribeNative(this, type, on);
      return;
    }
    if (!publicTypes.has(type)) {
      baseSubscribe.call(this, type, on);
      return;
    }
    let rec = records.get(this);
    if (on) {
      if (rec === undefined) {
        rec = { types: new Set(), running: new Map() };
        records.set(this, rec);
      }
      const first = rec.types.size === 0;
      rec.types.add(type);
      if (first) addEventListenerOn(this, INTERNAL, relay);
    } else if (rec !== undefined) {
      rec.types.delete(type);
      if (rec.types.size === 0) {
        removeEventListenerOn(this, INTERNAL, relay);
        rec.running.clear();
      }
    }
  };

  // ---- Whether the system pushes the window when the keyboard appears ----

  // Values kept when the activity is destroyed (before native lets go of it): afterwards reads and
  // writes happen only here
  const lastAdjust = new WeakMap();  // Activity -> name
  onActivityRelease((activity) => { lastAdjust.set(activity, nativeGet(activity, 'softInputAdjust')); });

  Object.defineProperties(Activity.prototype, {
    // The adjust bits of Java's softInputMode: 'unspecified' (default: acts as resize if the
    // activity has a visible scrollable container, otherwise as pan), 'resize' (does not push, only
    // dispatches insets; the window does not shrink even when full screen), 'pan' (pushes the whole
    // activity up so the focused view is visible), 'nothing'. Set it to 'resize' when JS moves out
    // of the keyboard's way itself. Only JS changes it, so there is no change event. A misspelled
    // name logs a warning and leaves the value unchanged. After the activity is destroyed it can
    // still be read and written, but has no effect
    softInputAdjust: {
      get() {
        const last = lastAdjust.get(this);
        return last !== undefined ? last : nativeGet(this, 'softInputAdjust');
      },
      set(value) {
        const name = enumProperty('softInputAdjust', value, 'softInputAdjust');
        if (name === IGNORE) return;
        if (lastAdjust.has(this)) lastAdjust.set(this, name);
        else nativeSet(this, 'softInputAdjust', name);
      },
      enumerable: true,
      configurable: true,
    },
  });
})
