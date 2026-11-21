// Animation: the CAAnimation family
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    POINT_FIELDS,
    RECT_FIELDS,
    TRANSFORM3D_FIELDS,
    SIZE_FIELDS,
    constructNative,
    defineNativeClass,
    kSubscribe,
    nativeCall,
    nativeClassCall,
    nativeGet,
    nativeGetObject,
    nativeGetObjectArray,
    nativeGetOwned,
    nativeOnly,
    nativeSet,
    nativeSetObjectArray,
    nativeSetOwned,
    ownAll,
    ownedValue,
    requireNative,
    shellOnly,
    structArg,
    subscribeNative,
    toBoolean,
    toInteger,
    toNumber,
    toNumbersOrNull,
    toPoint,
    toRect,
    toTransform3D,
    toSize,
  } = ctx;

  // These are defined in later parts, so forward to them (the original was one big IIFE relying on
  // function hoisting)
  const colorArg = (...a) => ctx.colorArg(...a);
  const colorString = (...a) => ctx.colorString(...a);

  defineNativeClass('CAMediaTimingFunction', class CAMediaTimingFunction extends NSObject {
    constructor() { nativeOnly(new.target); }

    static functionWithName(name) {
      return nativeClassCall('CAMediaTimingFunction', 'functionWithName:', [name]);
    }
    static functionWithControlPoints(c1x, c1y, c2x, c2y) {
      return nativeClassCall('CAMediaTimingFunction', 'functionWithControlPoints:',
                             [toNumber(c1x, 'c1x'), toNumber(c1y, 'c1y'),
                              toNumber(c2x, 'c2x'), toNumber(c2y, 'c2y')]);
    }
    // In ObjC this is an out-parameter (float[2]); here it returns a point instead. 0 and 3 are the
    // end points (always (0,0) and (1,1)); only 1 and 2 are control points
    controlPointAtIndex(index) {
      return toPoint(nativeCall(this, 'controlPointAtIndex:', [toInteger(index, 'index')]));
    }
  });

  // Base class of animations. Not directly constructible: ObjC's +animation can create one, but an
  // animation without a keyPath can't do anything, so there is no reason to offer it.
  //
  // It is an EventTarget: the 'start' and 'stop' events come from CAAnimationDelegate. The stop
  // event carries finished: **that fact can't be read from the animation object**, so it has to
  // travel on the event (that is the test for whether an event carries data).
  const CAAnimation = defineNativeClass('CAAnimation', class CAAnimation extends NSObject {
    constructor() { shellOnly(new.target, CAAnimation, 'CAAnimation'); super(); }

    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    // ---- Timing (from CAMediaTiming) ----
    // Seconds. **0 doesn't mean "no animation"**: when added to a layer, 0 is replaced by the
    // current transaction's animationDuration, or 0.25 seconds if there is none
    get duration() { requireNative(this, 'duration'); return nativeGet(this, 'duration'); }
    set duration(value) { requireNative(this, 'duration'); nativeSet(this, 'duration', toNumber(value, 'duration')); }
    // Start time relative to the parent timeline. Defaults to 0 = immediately
    get beginTime() { requireNative(this, 'beginTime'); return nativeGet(this, 'beginTime'); }
    set beginTime(value) { requireNative(this, 'beginTime'); nativeSet(this, 'beginTime', toNumber(value, 'beginTime')); }
    // Speed of time. 2 is twice as fast, 0 stops it. Defaults to 1
    get speed() { requireNative(this, 'speed'); return nativeGet(this, 'speed'); }
    set speed(value) { requireNative(this, 'speed'); nativeSet(this, 'speed', toNumber(value, 'speed')); }
    get timeOffset() { requireNative(this, 'timeOffset'); return nativeGet(this, 'timeOffset'); }
    set timeOffset(value) { requireNative(this, 'timeOffset'); nativeSet(this, 'timeOffset', toNumber(value, 'timeOffset')); }
    // How many times to repeat. May be fractional (1.5 = one and a half runs). Use Infinity for an
    // endless loop.
    //
    // **JSON has no Infinity** (JSON.stringify gives null), so on the bridge it is the string
    // 'infinity', converted at each end. JS still sees a number
    get repeatCount() {
      requireNative(this, 'repeatCount');
      return infinityIn(nativeGet(this, 'repeatCount'));
    }
    set repeatCount(value) {
      requireNative(this, 'repeatCount');
      nativeSet(this, 'repeatCount', infinityOut(value, 'repeatCount'));
    }
    get repeatDuration() {
      requireNative(this, 'repeatDuration');
      return infinityIn(nativeGet(this, 'repeatDuration'));
    }
    set repeatDuration(value) {
      requireNative(this, 'repeatDuration');
      nativeSet(this, 'repeatDuration', infinityOut(value, 'repeatDuration'));
    }
    // Runs backwards after finishing. Combine with repeatCount for a pulse
    get autoreverses() { requireNative(this, 'autoreverses'); return nativeGet(this, 'autoreverses'); }
    set autoreverses(value) { requireNative(this, 'autoreverses'); nativeSet(this, 'autoreverses', toBoolean(value)); }
    // What the property shows outside the animation's active interval. Defaults to 'removed'
    get fillMode() { requireNative(this, 'fillMode'); return nativeGet(this, 'fillMode'); }
    set fillMode(value) { requireNative(this, 'fillMode'); nativeSet(this, 'fillMode', value); }

    // ---- Curve and completion ----
    get timingFunction() { return nativeGetOwned(this, 'timingFunction'); }
    set timingFunction(value) { nativeSetOwned(this, 'timingFunction', value); }
    // Defaults to true: the animation is removed when it finishes and the property **snaps back to
    // the model value**. This is the behavior most often mistaken for a bug; the right approach is
    // to set the model value to the end value at the same time as adding the animation
    get removedOnCompletion() {
      requireNative(this, 'removedOnCompletion');
      return nativeGet(this, 'removedOnCompletion');
    }
    set removedOnCompletion(value) {
      requireNative(this, 'removedOnCompletion');
      nativeSet(this, 'removedOnCompletion', toBoolean(value));
    }
  });

  // Animates a single property. Not constructible itself; use CABasicAnimation.
  const CAPropertyAnimation = defineNativeClass('CAPropertyAnimation',
                                                class CAPropertyAnimation extends CAAnimation {
    constructor() {
      shellOnly(new.target, CAPropertyAnimation, 'CAPropertyAnimation');
      super();
    }

    // Which property to animate. Only names the runtime knows how to animate are accepted; anything
    // else throws right away and lists the full table
    get keyPath() { requireNative(this, 'keyPath'); return nativeGet(this, 'keyPath'); }
    set keyPath(value) { requireNative(this, 'keyPath'); nativeSet(this, 'keyPath', value); }
  });

  // Goes from one value to another.
  //
  // The type that fromValue / toValue / byValue take **depends on keyPath**: 'opacity' takes a
  // number, 'position' a CGPoint, 'strokeColor' a color, 'path' a UIBezierPath. So **set keyPath
  // first**, otherwise assignment throws.
  const CABasicAnimation = defineNativeClass('CABasicAnimation', class CABasicAnimation extends CAPropertyAnimation {
    constructor() {
      super();
      constructNative(this, new.target, 'CABasicAnimation', []);
    }

    // The common form: create it with its keyPath in one step
    static animationWithKeyPath(keyPath) {
      return nativeClassCall('CABasicAnimation', 'animationWithKeyPath:', [keyPath]);
    }

    // All three accessors **spell out** the nativeGet / nativeSet names as literals instead of
    // moving them into a helper: check-api.sh finds these names with a regex and couldn't see them
    // inside a helper. The same trade-off as not using macros for the enum tables: being visible to
    // the check matters more than saving a few lines
    get fromValue() {
      const object = nativeGetObject(this, 'fromValue');
      return object === null ? animScalarOut(nativeGet(this, 'fromValue'))
                             : animObjectOut(object);
    }
    set fromValue(value) {
      if (value === null || value === undefined) {
        nativeSetOwned(this, 'fromValue', null);
        nativeSet(this, 'fromValue', null);
        return;
      }
      const object = animObjectIn(value, 'fromValue');
      if (object === null) return;             // bad color, already warned
      if (object !== undefined) { nativeSetOwned(this, 'fromValue', object); return; }
      nativeSet(this, 'fromValue', animScalarIn(value, 'fromValue'));
    }
    get toValue() {
      const object = nativeGetObject(this, 'toValue');
      return object === null ? animScalarOut(nativeGet(this, 'toValue'))
                             : animObjectOut(object);
    }
    set toValue(value) {
      if (value === null || value === undefined) {
        nativeSetOwned(this, 'toValue', null);
        nativeSet(this, 'toValue', null);
        return;
      }
      const object = animObjectIn(value, 'toValue');
      if (object === null) return;
      if (object !== undefined) { nativeSetOwned(this, 'toValue', object); return; }
      nativeSet(this, 'toValue', animScalarIn(value, 'toValue'));
    }
    // Relative amount: toValue = fromValue + byValue
    get byValue() {
      const object = nativeGetObject(this, 'byValue');
      return object === null ? animScalarOut(nativeGet(this, 'byValue'))
                             : animObjectOut(object);
    }
    set byValue(value) {
      if (value === null || value === undefined) {
        nativeSetOwned(this, 'byValue', null);
        nativeSet(this, 'byValue', null);
        return;
      }
      const object = animObjectIn(value, 'byValue');
      if (object === null) return;
      if (object !== undefined) { nativeSetOwned(this, 'byValue', object); return; }
      nativeSet(this, 'byValue', animScalarIn(value, 'byValue'));
    }
  });

  // Several keyframes, or moving along a path.
  //
  // As with CABasicAnimation's toValue, the type of values depends on keyPath, so likewise **set
  // keyPath first**. Once path is given, values has no effect.
  defineNativeClass('CAKeyframeAnimation',
                    class CAKeyframeAnimation extends CAPropertyAnimation {
    constructor() {
      super();
      constructNative(this, new.target, 'CAKeyframeAnimation', []);
    }
    static animationWithKeyPath(keyPath) {
      return nativeClassCall('CAKeyframeAnimation', 'animationWithKeyPath:', [keyPath]);
    }

    // A sequence of keyframe values. Colors, paths and images go through the object-array channel,
    // numbers and structs through the scalar channel; the same division of work as toValue: JS
    // picks the channel by the value's shape, native checks the type against keyPath
    get values() {
      const objects = nativeGetObjectArray(this, 'values');
      if (objects.length > 0) return ownAll(this, 'values', objects).map(animObjectOut);
      const list = nativeGet(this, 'values');
      return list === null ? null : list.map(animScalarOut);
    }
    set values(value) {
      if (value === null || value === undefined) {
        nativeSet(this, 'values', null);
        return;
      }
      const list = Array.from(value);
      const first = list.length > 0 ? list[0] : undefined;
      if (typeof first === 'string' || first instanceof UIColor ||
          first instanceof UIBezierPath || first instanceof UIImage) {
        const objects = [];
        for (const item of list) {
          const object = animObjectIn(item, 'values');
          if (object === null || object === undefined) return;  // invalid, already warned
          objects.push(object);
        }
        nativeSetObjectArray(this, 'values', objects);
        ownAll(this, 'values', objects);
        return;
      }
      nativeSet(this, 'values', list.map((item) => animScalarIn(item, 'values')));
    }

    // Moves along this path. **Giving it makes values void** (the header's own words).
    // Same as CAShapeLayer.path: the object you write is returned as is
    get path() {
      const mine = ownedValue(this, 'path');
      return mine === undefined ? nativeGetObject(this, 'path') : mine;
    }
    set path(value) { nativeSetOwned(this, 'path', value); }

    // Where each frame falls in 0…1. null means evenly spaced
    get keyTimes() { requireNative(this, 'keyTimes'); return nativeGet(this, 'keyTimes'); }
    set keyTimes(value) { requireNative(this, 'keyTimes'); nativeSet(this, 'keyTimes', toNumbersOrNull(value, 'keyTimes')); }
    // One curve per **segment**, so the count is values.length - 1
    get timingFunctions() {
      return ownAll(this, 'timingFunctions', nativeGetObjectArray(this, 'timingFunctions'));
    }
    set timingFunctions(value) {
      const list = Array.from(value || []);
      nativeSetObjectArray(this, 'timingFunctions', list);
      ownAll(this, 'timingFunctions', list);
    }
    // 'linear' (default) / 'discrete' / 'paced' / 'cubic' / 'cubicPaced'.
    // paced and cubicPaced **ignore keyTimes and timingFunctions**
    get calculationMode() {
      requireNative(this, 'calculationMode');
      return nativeGet(this, 'calculationMode');
    }
    set calculationMode(value) {
      requireNative(this, 'calculationMode');
      nativeSet(this, 'calculationMode', value);
    }
    // Whether to rotate along the tangent when following a path. Defaults to null = no rotation;
    // **only meaningful when path is given**
    get rotationMode() {
      requireNative(this, 'rotationMode');
      return nativeGet(this, 'rotationMode');
    }
    set rotationMode(value) {
      requireNative(this, 'rotationMode');
      nativeSet(this, 'rotationMode', value);
    }
    // The next three are only used by cubic / cubicPaced (Kochanek-Bartels splines), each value in
    // -1…1. Missing values count as 0; giving none at all is Catmull-Rom
    get tensionValues() {
      requireNative(this, 'tensionValues');
      return nativeGet(this, 'tensionValues');
    }
    set tensionValues(value) {
      requireNative(this, 'tensionValues');
      nativeSet(this, 'tensionValues', toNumbersOrNull(value, 'tensionValues'));
    }
    get continuityValues() {
      requireNative(this, 'continuityValues');
      return nativeGet(this, 'continuityValues');
    }
    set continuityValues(value) {
      requireNative(this, 'continuityValues');
      nativeSet(this, 'continuityValues', toNumbersOrNull(value, 'continuityValues'));
    }
    get biasValues() { requireNative(this, 'biasValues'); return nativeGet(this, 'biasValues'); }
    set biasValues(value) { requireNative(this, 'biasValues'); nativeSet(this, 'biasValues', toNumbersOrNull(value, 'biasValues')); }
  });

  // Spring. It is a subclass of CABasicAnimation, so fromValue / toValue work as usual; only **the
  // way it travels** is decided by four physical parameters instead of duration and a curve.
  //
  // iOS 17's initWithPerceptualDuration:bounce: isn't implemented yet: the construction channel
  // only passes object handles and can't pass scalars. perceptualDuration and bounce can be read;
  // the system derives them from the current parameters.
  defineNativeClass('CASpringAnimation', class CASpringAnimation extends CABasicAnimation {
    constructor() {
      super();
      constructNative(this, new.target, 'CASpringAnimation', []);
    }
    static animationWithKeyPath(keyPath) {
      return nativeClassCall('CASpringAnimation', 'animationWithKeyPath:', [keyPath]);
    }

    // Mass attached to the end of the spring; must be greater than 0. Defaults to 1. Larger is
    // heavier and oscillates longer
    get mass() { requireNative(this, 'mass'); return nativeGet(this, 'mass'); }
    set mass(value) { requireNative(this, 'mass'); nativeSet(this, 'mass', toNumber(value, 'mass')); }
    // Stiffness; must be greater than 0. Defaults to 100. Larger is faster
    get stiffness() { requireNative(this, 'stiffness'); return nativeGet(this, 'stiffness'); }
    set stiffness(value) { requireNative(this, 'stiffness'); nativeSet(this, 'stiffness', toNumber(value, 'stiffness')); }
    // Damping; must be >= 0. Defaults to 10. Larger oscillates less; large enough and it stops
    // without bouncing back
    get damping() { requireNative(this, 'damping'); return nativeGet(this, 'damping'); }
    set damping(value) { requireNative(this, 'damping'); nativeSet(this, 'damping', toNumber(value, 'damping')); }
    // Initial velocity. Defaults to 0 = at rest. Positive values rush toward the end, negative ones
    // the opposite way
    get initialVelocity() {
      requireNative(this, 'initialVelocity');
      return nativeGet(this, 'initialVelocity');
    }
    set initialVelocity(value) {
      requireNative(this, 'initialVelocity');
      nativeSet(this, 'initialVelocity', toNumber(value, 'initialVelocity'));
    }
    // Whether true overdamping is allowed. Defaults to false, in which case overdamping is treated
    // as critical damping
    get allowsOverdamping() {
      requireNative(this, 'allowsOverdamping');
      return nativeGet(this, 'allowsOverdamping');
    }
    set allowsOverdamping(value) {
      requireNative(this, 'allowsOverdamping');
      nativeSet(this, 'allowsOverdamping', toBoolean(value));
    }

    // The next three are read-only, computed by the system from the current four parameters.
    // **duration has no effect on springs**; to know when it comes to rest, read settlingDuration
    get settlingDuration() {
      requireNative(this, 'settlingDuration');
      return nativeGet(this, 'settlingDuration');
    }
    get perceptualDuration() {
      requireNative(this, 'perceptualDuration');
      return nativeGet(this, 'perceptualDuration');
    }
    get bounce() { requireNative(this, 'bounce'); return nativeGet(this, 'bounce'); }
  });

  // A group of animations running together. The group's own duration / repeatCount govern the whole
  // group, and the members' times all fall within the group's timeline.
  defineNativeClass('CAAnimationGroup', class CAAnimationGroup extends CAAnimation {
    constructor() {
      super();
      constructNative(this, new.target, 'CAAnimationGroup', []);
    }

    // On the native side the group holds these animations, so the JS side needs a matching edge
    // too; otherwise once JS drops its reference the wrappers get collected and the listeners
    // attached to them are gone when read back
    get animations() {
      return ownAll(this, 'animations', nativeGetObjectArray(this, 'animations'));
    }
    set animations(value) {
      const list = Array.from(value || []);
      nativeSetObjectArray(this, 'animations', list);
      ownAll(this, 'animations', list);
    }
  });

  // JSON can't carry Infinity, so it becomes a string on the bridge. Negative infinity isn't
  // handled: these two properties are a "count" and a "duration", where negative values make no
  // sense
  const infinityIn = (value) => (value === 'infinity' ? Infinity : value);
  const infinityOut = (value, what) => (value === Infinity ? 'infinity' : toNumber(value, what));

  // Which channel a value takes is decided by **the value's shape** (JS knows that itself); whether
  // the value fits keyPath is judged by the **native layer** (only it has that table).

  // Read back through the object channel: colors become strings, paths are returned as is
  function animObjectOut(object) {
    return object instanceof UIColor ? colorString(object) : object;
  }
  // Read back through the scalar channel: numbers as is, structs recognized by their fields
  function animScalarOut(value) {
    if (value === null || typeof value === 'number') return value;
    if ('m11' in value) return toTransform3D(value);
    if ('width' in value) return 'x' in value ? toRect(value) : toSize(value);
    return toPoint(value);
  }
  // Whether a written value should go through the object channel. undefined = no, null = invalid
  // (already warned)
  function animObjectIn(value, what) {
    // UIImage is defined in a later part, but it lives on the global object, so it exists by the
    // time this is called
    if (value instanceof UIBezierPath || value instanceof UIImage) return value;
    if (typeof value !== 'string' && !(value instanceof UIColor)) return undefined;
    const color = colorArg(value, what);
    return color === undefined ? null : color;
  }
  // Struct arguments: recognized by their fields, so the caller doesn't say which kind. Native
  // checks again against keyPath
  function animScalarIn(value, what) {
    if (typeof value === 'number') return value;
    if (value != null && typeof value === 'object') {
      if ('m11' in value) return structArg(value, TRANSFORM3D_FIELDS, what);
      if ('width' in value) {
        return 'x' in value ? structArg(value, RECT_FIELDS, what)
                            : structArg(value, SIZE_FIELDS, what);
      }
      if ('x' in value) return structArg(value, POINT_FIELDS, what);
    }
    throw new TypeError(
      what + ' needs a number, a CGPoint / CGSize / CGRect / CATransform3D, a color, a UIBezierPath, or a UIImage');
  }

  // Run loops. Only mainRunLoop is offered: JS runs on the main thread, so currentRunLoop always
  // equals it. It is exposed because CADisplayLink.addToRunLoop can't do without this argument.

})
