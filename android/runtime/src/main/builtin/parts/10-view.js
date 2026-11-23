// The native classes used by the first vertical slice: Context, Activity, View, ViewGroup,
// LinearLayout, TextView.
//
// Button is not bound: it is just a TextView with the system theme's styling, with no capability
// TextView lacks. Any view can be tapped, and the app defines its own styling (the "ready-made
// components are not bound" rule).
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Rules: classes are put on the global object under their simple class names; Java's getText() /
// setText() are merged into one property, text; the class hierarchy follows Android. Handwritten
// for now; bindgen will generate it later. JS classes can extend them, but inheritance exists only
// in the JS layer (see nearestNative in 01-bridge.js).
(function (ctx) {
  'use strict';

  const {
    EventTarget,
    abstractOnly,
    constructNative,
    defineNativeClass,
    kSubscribe,
    makeWindowInsets,
    nativeCall,
    nativeCallObject,
    nativeGet,
    nativeOnly,
    nativeSet,
    own,
    ownOne,
    requireInstance,
    subscribeNative,
    toInteger,
    toText,
  } = ctx;

  // Events native actually dispatches. Other names are JS's own custom events and native need not
  // be told
  const viewEvents = new Set(['click']);

  // ---- Context, Activity: created by the system, cannot be new'ed ----

  class Context extends EventTarget {
    constructor() {
      nativeOnly(new.target);
      super();
    }
  }
  defineNativeClass('Context', Context);

  // Events native actually dispatches on an activity
  const activityEvents = new Set(['windowinsetschange']);

  class Activity extends Context {
    // Window insets (safe area): how much the status bar, navigation bar, cutout, keyboard… each
    // take up. Each read is a new snapshot. null before the window is attached to the screen (at
    // onCreate), because the system has not dispatched any yet
    get windowInsets() {
      const raw = nativeGet(this, 'windowInsets');
      return raw === null ? null : makeWindowInsets(raw);
    }

    [kSubscribe](type, on) {
      if (activityEvents.has(type)) subscribeNative(this, type, on);
    }

    // Sets the view as the activity's content. The activity holds it
    setContentView(view) {
      requireInstance(view, View, 'setContentView');
      nativeCall(this, 'setContentView', [view]);
      own(this, 'contentView', view);
    }
  }
  defineNativeClass('Activity', Activity);

  // ---- The View family ----

  class View extends EventTarget {
    constructor(context) {
      super();
      if (arguments.length < 1) {
        throw new TypeError("Failed to construct '" + new.target.name + "': 1 argument required.");
      }
      requireInstance(context, Context, 'new ' + new.target.name);
      constructNative(this, new.target, 'View', [context]);
    }

    // Padding, in pixels, as in Android's API. Only the app itself can change it, so there is no
    // change event
    get paddingLeft() { return nativeGet(this, 'paddingLeft'); }
    get paddingTop() { return nativeGet(this, 'paddingTop'); }
    get paddingRight() { return nativeGet(this, 'paddingRight'); }
    get paddingBottom() { return nativeGet(this, 'paddingBottom'); }

    setPadding(left, top, right, bottom) {
      if (arguments.length < 4) {
        throw new TypeError("Failed to execute 'setPadding': 4 arguments required, but only " +
                            arguments.length + ' present.');
      }
      // Convert all four before crossing the bridge: if one is wrong, the whole call has no effect
      const values = [
        toInteger(left, 'setPadding'),
        toInteger(top, 'setPadding'),
        toInteger(right, 'setPadding'),
        toInteger(bottom, 'setPadding'),
      ];
      nativeCall(this, 'setPadding', values);
    }

    [kSubscribe](type, on) {
      if (viewEvents.has(type)) subscribeNative(this, type, on);
    }
  }
  defineNativeClass('View', View);

  class ViewGroup extends View {
    constructor(context) {
      abstractOnly(new.target, ViewGroup);
      super(context);
    }

    get childCount() { return nativeGet(this, 'childCount'); }

    // Adds a child view. The parent holds it. If it already has a parent, Java throws
    // IllegalStateException
    addView(child) {
      requireInstance(child, View, 'addView');
      nativeCall(this, 'addView', [child]);
      ownOne(this, 'children', child);
    }

    // The child view at index; null when out of range
    getChildAt(index) {
      return nativeCallObject(this, 'getChildAt', [toInteger(index, 'getChildAt')]);
    }
  }
  defineNativeClass('ViewGroup', ViewGroup);

  class LinearLayout extends ViewGroup {
    constructor(context) {
      super(context);
      constructNative(this, new.target, 'LinearLayout', [context]);
    }
  }
  defineNativeClass('LinearLayout', LinearLayout);

  class TextView extends View {
    constructor(context) {
      super(context);
      constructNative(this, new.target, 'TextView', [context]);
    }

    get text() { return nativeGet(this, 'text'); }
    set text(v) { nativeSet(this, 'text', toText(v)); }
  }
  defineNativeClass('TextView', TextView);

})
