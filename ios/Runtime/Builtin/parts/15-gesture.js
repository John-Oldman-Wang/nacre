// Gesture recognizers
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    POINT_FIELDS,
    constructNative,
    defineNativeClass,
    has,
    kSubscribe,
    nativeCall,
    nativeGet,
    nativeGetObject,
    nativeGetObjectArray,
    nativeSet,
    nativeSetObjectArray,
    requireNative,
    structArg,
    subscribeNative,
    toBoolean,
    toInteger,
    toNumber,
    toPoint,
    nearestNative,
  } = ctx;

  // ---- Gesture recognizers ----
  //
  // The "parallel, preempting" one of iOS's four event mechanisms. It isn't a view but an object
  // **attached to a view**: it receives touches on the view and all its subviews, and reports when
  // it recognizes a certain gesture.
  //
  // In ObjC it is target-action, and the action reads state itself. Here the states are event names
  // (began / changed / ended / cancelled). Not to look like the Web, but because one turn later
  // state may already have moved on (after a gesture ends it has been reset to possible), so JS
  // can't read back the state at the moment the event happened.
  //
  // Tap and swipe are **discrete** gestures: they only fire ended (called recognized in ObjC, an
  // alias of ended).
  // Long press, pan, pinch, rotation and screen-edge pan are **continuous** gestures:
  // began → changed* → ended / cancelled.
  const UIGestureRecognizer = defineNativeClass('UIGestureRecognizer',
                                                class UIGestureRecognizer extends NSObject {
    constructor() {
      super();
      // The base class recognizes no gesture itself; in ObjC it only exists to be subclassed
      if (nearestNative(new.target) === UIGestureRecognizer) {
        throw new TypeError(
          'Illegal constructor: UIGestureRecognizer is abstract; construct one of ' +
          'its subclasses instead: UITapGestureRecognizer, ' +
          'UILongPressGestureRecognizer, UIPanGestureRecognizer, ' +
          'UIPinchGestureRecognizer, UIRotationGestureRecognizer, ' +
          'UISwipeGestureRecognizer, UIScreenEdgePanGestureRecognizer');
      }
    }

    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    // Reading it in a callback gives the state **at the moment the callback runs**, not when the
    // event happened.
    // Measured: in a tap's ended callback it is possible (the recognizer has already reset); in a
    // long press's began callback with the finger still down it is began. To know the phase, look
    // at the event name
    get state() { requireNative(this, 'state'); return nativeGet(this, 'state'); }
    // The view it is attached to. A back edge, not ownership
    get view() {
      requireNative(this, 'view');
      return nativeGetObject(this, 'view');
    }
    get isEnabled() { requireNative(this, 'isEnabled'); return nativeGet(this, 'isEnabled'); }
    set isEnabled(value) { requireNative(this, 'isEnabled'); nativeSet(this, 'isEnabled', toBoolean(value)); }
    // Whether to send touchesCancelled to the view once the gesture is recognized. Defaults to true
    get cancelsTouchesInView() {
      requireNative(this, 'cancelsTouchesInView');
      return nativeGet(this, 'cancelsTouchesInView');
    }
    set cancelsTouchesInView(value) {
      requireNative(this, 'cancelsTouchesInView');
      nativeSet(this, 'cancelsTouchesInView', toBoolean(value));
    }
    get delaysTouchesBegan() {
      requireNative(this, 'delaysTouchesBegan');
      return nativeGet(this, 'delaysTouchesBegan');
    }
    set delaysTouchesBegan(value) {
      requireNative(this, 'delaysTouchesBegan');
      nativeSet(this, 'delaysTouchesBegan', toBoolean(value));
    }
    get delaysTouchesEnded() {
      requireNative(this, 'delaysTouchesEnded');
      return nativeGet(this, 'delaysTouchesEnded');
    }
    set delaysTouchesEnded(value) {
      requireNative(this, 'delaysTouchesEnded');
      nativeSet(this, 'delaysTouchesEnded', toBoolean(value));
    }
    get numberOfTouches() {
      requireNative(this, 'numberOfTouches');
      return nativeGet(this, 'numberOfTouches');
    }
    // This recognizer only recognizes after the other one has definitely failed. Typical use: a
    // single tap waits for a double tap to fail.
    // No ownership edge: measured, UIKit doesn't make either side hold the other; once the
    // relationship is set up, releasing either one frees it immediately. Each recognizer is held by
    // the view it is on
    requireGestureRecognizerToFail(otherGestureRecognizer) {
      nativeCall(this, 'requireGestureRecognizerToFail:', [otherGestureRecognizer]);
    }
    // Which recognizers it can recognize simultaneously with. When the system asks on the spot, the
    // runtime answers from this table without going into JS.
    // No ownership edge: native stores weak references, and each recognizer is held by the view it
    // is on.
    // Only usable on recognizers you `new`ed yourself; writing it on UIKit's built-in ones throws
    get recognizesSimultaneouslyWith() {
      requireNative(this, 'recognizesSimultaneouslyWith');
      return nativeGetObjectArray(this, 'recognizesSimultaneouslyWith');
    }
    set recognizesSimultaneouslyWith(value) {
      requireNative(this, 'recognizesSimultaneouslyWith');
      if (!Array.isArray(value)) {
        throw new TypeError('recognizesSimultaneouslyWith needs an array of UIGestureRecognizer');
      }
      nativeSetObjectArray(this, 'recognizesSimultaneouslyWith', value);
    }
  });

  defineNativeClass('UITapGestureRecognizer',
                    class UITapGestureRecognizer extends UIGestureRecognizer {
    constructor() {
      super();
      constructNative(this, new.target, 'UITapGestureRecognizer', []);
    }
    // How many taps it takes. Defaults to 1; 2 is a double tap
    get numberOfTapsRequired() {
      requireNative(this, 'numberOfTapsRequired');
      return nativeGet(this, 'numberOfTapsRequired');
    }
    set numberOfTapsRequired(value) {
      requireNative(this, 'numberOfTapsRequired');
      nativeSet(this, 'numberOfTapsRequired', toInteger(value, 'numberOfTapsRequired'));
    }
    // How many fingers it takes. Defaults to 1
    get numberOfTouchesRequired() {
      requireNative(this, 'numberOfTouchesRequired');
      return nativeGet(this, 'numberOfTouchesRequired');
    }
    set numberOfTouchesRequired(value) {
      requireNative(this, 'numberOfTouchesRequired');
      nativeSet(this, 'numberOfTouchesRequired', toInteger(value, 'numberOfTouchesRequired'));
    }
  });

  defineNativeClass('UILongPressGestureRecognizer',
                    class UILongPressGestureRecognizer extends UIGestureRecognizer {
    constructor() {
      super();
      constructNative(this, new.target, 'UILongPressGestureRecognizer', []);
    }
    // How long to hold, in **seconds**. Defaults to 0.5
    get minimumPressDuration() {
      requireNative(this, 'minimumPressDuration');
      return nativeGet(this, 'minimumPressDuration');
    }
    set minimumPressDuration(value) {
      requireNative(this, 'minimumPressDuration');
      nativeSet(this, 'minimumPressDuration', toNumber(value, 'minimumPressDuration'));
    }
    // How far the finger may move before recognition, in points. Defaults to 10. No limit after
    // recognition
    get allowableMovement() {
      requireNative(this, 'allowableMovement');
      return nativeGet(this, 'allowableMovement');
    }
    set allowableMovement(value) {
      requireNative(this, 'allowableMovement');
      nativeSet(this, 'allowableMovement', toNumber(value, 'allowableMovement'));
    }
    // How many complete taps must come before the press. Defaults to 0
    get numberOfTapsRequired() {
      requireNative(this, 'numberOfTapsRequired');
      return nativeGet(this, 'numberOfTapsRequired');
    }
    set numberOfTapsRequired(value) {
      requireNative(this, 'numberOfTapsRequired');
      nativeSet(this, 'numberOfTapsRequired', toInteger(value, 'numberOfTapsRequired'));
    }
    get numberOfTouchesRequired() {
      requireNative(this, 'numberOfTouchesRequired');
      return nativeGet(this, 'numberOfTouchesRequired');
    }
    set numberOfTouchesRequired(value) {
      requireNative(this, 'numberOfTouchesRequired');
      nativeSet(this, 'numberOfTouchesRequired', toInteger(value, 'numberOfTouchesRequired'));
    }
  });

  // Pan. A continuous gesture: began once the finger has moved far enough, then changed on every
  // move
  const UIPanGestureRecognizer = defineNativeClass('UIPanGestureRecognizer',
                                                   class UIPanGestureRecognizer extends UIGestureRecognizer {
    constructor() {
      super();
      constructNative(this, new.target, 'UIPanGestureRecognizer', []);
    }
    // Minimum number of fingers. Defaults to 1
    get minimumNumberOfTouches() {
      requireNative(this, 'minimumNumberOfTouches');
      return nativeGet(this, 'minimumNumberOfTouches');
    }
    set minimumNumberOfTouches(value) {
      requireNative(this, 'minimumNumberOfTouches');
      nativeSet(this, 'minimumNumberOfTouches', toInteger(value, 'minimumNumberOfTouches'));
    }
    // Maximum number of fingers down. Defaults to 4294967295 (measured, UINT_MAX), i.e. no limit
    get maximumNumberOfTouches() {
      requireNative(this, 'maximumNumberOfTouches');
      return nativeGet(this, 'maximumNumberOfTouches');
    }
    set maximumNumberOfTouches(value) {
      requireNative(this, 'maximumNumberOfTouches');
      nativeSet(this, 'maximumNumberOfTouches', toInteger(value, 'maximumNumberOfTouches'));
    }
    // Which kinds of scroll input it accepts (mouse wheel, trackpad). A bitmask as an array of
    // strings; empty by default
    get allowedScrollTypesMask() {
      requireNative(this, 'allowedScrollTypesMask');
      return nativeGet(this, 'allowedScrollTypesMask');
    }
    set allowedScrollTypesMask(value) {
      requireNative(this, 'allowedScrollTypesMask');
      nativeSet(this, 'allowedScrollTypesMask', value);
    }
    // How far the finger has moved since the gesture began, in view's coordinate space. Passing
    // null for view means the window's coordinate space. In a callback it reads the value at the
    // moment the callback runs; the value at the moment of ended is on the event object
    translationInView(view) {
      return toPoint(nativeCall(this, 'translationInView:', [view]));
    }
    // Sets the translation to a new value and keeps accumulating from it. Has no effect when no
    // gesture is in progress (measured)
    setTranslation(translation, options) {
      const p = structArg(translation, POINT_FIELDS, 'setTranslation');
      const o = options || {};
      if (!has(o, 'inView')) throw new TypeError('setTranslation needs { inView }');
      nativeCall(this, 'setTranslation:inView:', [p, o.inView]);
    }
    // The finger's velocity, in points per second, in view's coordinate space
    velocityInView(view) {
      return toPoint(nativeCall(this, 'velocityInView:', [view]));
    }
  });

  // Pinch. A continuous gesture with two fingers
  defineNativeClass('UIPinchGestureRecognizer',
                    class UIPinchGestureRecognizer extends UIGestureRecognizer {
    constructor() {
      super();
      constructNative(this, new.target, 'UIPinchGestureRecognizer', []);
    }
    // The distance between the two fingers as a multiple of what it was when the gesture began.
    // Defaults to 1. Writable: after writing, it continues from that value
    get scale() { requireNative(this, 'scale'); return nativeGet(this, 'scale'); }
    set scale(value) { requireNative(this, 'scale'); nativeSet(this, 'scale', toNumber(value, 'scale')); }
    // How much scale changes per second
    get velocity() { requireNative(this, 'velocity'); return nativeGet(this, 'velocity'); }
  });

  // Rotation. A continuous gesture with two fingers
  defineNativeClass('UIRotationGestureRecognizer',
                    class UIRotationGestureRecognizer extends UIGestureRecognizer {
    constructor() {
      super();
      constructNative(this, new.target, 'UIRotationGestureRecognizer', []);
    }
    // How far it has rotated since the gesture began, in **radians**. Defaults to 0. Writable
    get rotation() { requireNative(this, 'rotation'); return nativeGet(this, 'rotation'); }
    set rotation(value) {
      requireNative(this, 'rotation');
      nativeSet(this, 'rotation', toNumber(value, 'rotation'));
    }
    // Radians per second
    get velocity() { requireNative(this, 'velocity'); return nativeGet(this, 'velocity'); }
  });

  // Swipe. A discrete gesture: fires ended only once, when recognized
  defineNativeClass('UISwipeGestureRecognizer',
                    class UISwipeGestureRecognizer extends UIGestureRecognizer {
    constructor() {
      super();
      constructNative(this, new.target, 'UISwipeGestureRecognizer', []);
    }
    // How many fingers it takes. Defaults to 1
    get numberOfTouchesRequired() {
      requireNative(this, 'numberOfTouchesRequired');
      return nativeGet(this, 'numberOfTouchesRequired');
    }
    set numberOfTouchesRequired(value) {
      requireNative(this, 'numberOfTouchesRequired');
      nativeSet(this, 'numberOfTouchesRequired', toInteger(value, 'numberOfTouchesRequired'));
    }
    // Which directions it recognizes. A bitmask as an array of strings, defaults to ['right']. The
    // name <-> value table and the error for a wrong name are both in the native layer
    get direction() { requireNative(this, 'direction'); return nativeGet(this, 'direction'); }
    set direction(value) { requireNative(this, 'direction'); nativeSet(this, 'direction', value); }
  });

  // Screen-edge pan. A subclass of pan that only recognizes swipes coming in from the screen edge
  defineNativeClass('UIScreenEdgePanGestureRecognizer',
                    class UIScreenEdgePanGestureRecognizer extends UIPanGestureRecognizer {
    constructor() {
      super();
      constructNative(this, new.target, 'UIScreenEdgePanGestureRecognizer', []);
    }
    // Which edges it recognizes. A bitmask as an array of strings, empty by default: without
    // setting it nothing is ever recognized
    get edges() { requireNative(this, 'edges'); return nativeGet(this, 'edges'); }
    set edges(value) { requireNative(this, 'edges'); nativeSet(this, 'edges', value); }
  });

})
