// Scrolling: on View, the scroll position, scrollbars, overscroll effect, fading edges, nested
// scrolling and the scroll event (any view can scroll; plain views do not limit the range);
// ScrollView and HorizontalScrollView (one child at a time, scrolling limited to the content's
// extent).
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Units are pixels (durations milliseconds), as in Android's API. Enums are strings: a wrong
// property value logs a warning and leaves the value unchanged (decided on the native side), wrong
// method arguments throw TypeError. The scroll event carries no data, as on the Web and iOS: read
// scrollX / scrollY for the position. AndroidX's NestedScrollView is not bound (the project allows
// only two AndroidX classes).
//
// The native side is ScrollDomain.kt in android/runtime.
(function (ctx) {
  'use strict';

  const {
    colorArgument,
    colorProperty,
    colorText,
    constructNative,
    describeValue,
    kSubscribe,
    nativeCall,
    nativeCallObject,
    nativeGet,
    nativeSet,
    own,
    requireInstance,
    subscribeNative,
    toInteger,
    toText,
  } = ctx;
  const { View, ViewGroup, Drawable } = globalThis;
  const { defineNativeClass } = ctx;

  // ---- Helpers ----

  function requireArgs(args, count, what) {
    if (args.length < count) {
      throw new TypeError("Failed to execute '" + what + "': " + count + ' argument' +
                          (count > 1 ? 's' : '') + ' required, but only ' + args.length + ' present.');
    }
  }
  // Adds members to an existing class, like class syntax, non-enumerable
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
  const integerProp = (name) => [
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, toInteger(v, name)); },
  ];
  const booleanProp = (name) => [
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, Boolean(v)); },
  ];
  // Enum properties: converted to a string as is and handed over; native logs a warning for unknown
  // names
  const enumProp = (name) => [
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, toText(v)); },
  ];
  const colorProp = (name) => [
    function () { return colorText(nativeGet(this, name)); },
    function (v) {
      const argb = colorProperty(name, v);
      if (argb !== null) nativeSet(this, name, argb);
    },
  ];
  const readOnly = (name) => [function () { return nativeGet(this, name); }, undefined];
  // Scrollbar thumb and track: the view holds them
  const drawableProp = (name, setter, getter) => [
    function () { return own(this, name, nativeCallObject(this, getter, [])); },
    function (v) {
      const d = v == null ? null : requireInstance(v, Drawable, name);
      nativeCall(this, setter, [d]);
      own(this, name, d);
    },
  ];
  // Methods with two integer arguments (scrollTo, smoothScrollBy…)
  const twoInts = (name) => function (x, y) {
    requireArgs(arguments, 2, name);
    nativeCall(this, name, [toInteger(x, name), toInteger(y, name)]);
  };
  // Direction argument: a string; native throws TypeError for unknown ones. Returns whether it
  // scrolled
  const directional = (name) => function (direction) {
    requireArgs(arguments, 1, name);
    return nativeCall(this, name, [toText(direction)]);
  };

  // ---- Added to View ----

  addAccessors(View.prototype, {
    // How far the content has scrolled, pixels. Writing it is scrollTo
    scrollX: integerProp('scrollX'),
    scrollY: integerProp('scrollY'),
    // Whether it can still be pulled past the end after scrolling to it (a stretch on Android 12 and
    // later, a glow on 11)
    overScrollMode: enumProp('overScrollMode'),
    isVerticalScrollBarEnabled: booleanProp('isVerticalScrollBarEnabled'),
    isHorizontalScrollBarEnabled: booleanProp('isHorizontalScrollBarEnabled'),
    // Scrollbars fade out when not scrolling
    isScrollbarFadingEnabled: booleanProp('isScrollbarFadingEnabled'),
    // How long the fade takes and how long after stopping it starts, milliseconds
    scrollBarFadeDuration: integerProp('scrollBarFadeDuration'),
    scrollBarDefaultDelayBeforeFade: integerProp('scrollBarDefaultDelayBeforeFade'),
    // Scrollbar thickness, pixels
    scrollBarSize: integerProp('scrollBarSize'),
    scrollBarStyle: enumProp('scrollBarStyle'),
    verticalScrollbarPosition: enumProp('verticalScrollbarPosition'),
    verticalScrollbarWidth: readOnly('verticalScrollbarWidth'),
    verticalScrollbarThumbDrawable: drawableProp('verticalScrollbarThumbDrawable',
      'setVerticalScrollbarThumbDrawable', 'getVerticalScrollbarThumbDrawable'),
    verticalScrollbarTrackDrawable: drawableProp('verticalScrollbarTrackDrawable',
      'setVerticalScrollbarTrackDrawable', 'getVerticalScrollbarTrackDrawable'),
    horizontalScrollbarThumbDrawable: drawableProp('horizontalScrollbarThumbDrawable',
      'setHorizontalScrollbarThumbDrawable', 'getHorizontalScrollbarThumbDrawable'),
    horizontalScrollbarTrackDrawable: drawableProp('horizontalScrollbarTrackDrawable',
      'setHorizontalScrollbarTrackDrawable', 'getHorizontalScrollbarTrackDrawable'),
    // Draws a thin line on each side that can still be scrolled toward. A bitmask: an array of
    // strings; if one is unrecognized, the whole write has no effect
    scrollIndicators: [
      function () { return nativeGet(this, 'scrollIndicators'); },
      function (v) {
        if (v === null || typeof v !== 'object' || typeof v[Symbol.iterator] !== 'function') {
          throw new TypeError('scrollIndicators: expected an array, got ' + describeValue(v));
        }
        nativeSet(this, 'scrollIndicators', Array.from(v, toText));
      },
    ],
    // Fading edges: content fades out as it scrolls to the edge
    isVerticalFadingEdgeEnabled: booleanProp('isVerticalFadingEdgeEnabled'),
    isHorizontalFadingEdgeEnabled: booleanProp('isHorizontalFadingEdgeEnabled'),
    verticalFadingEdgeLength: readOnly('verticalFadingEdgeLength'),
    horizontalFadingEdgeLength: readOnly('horizontalFadingEdgeLength'),
    isNestedScrollingEnabled: booleanProp('isNestedScrollingEnabled'),
  });

  addMethods(View.prototype, {
    scrollTo: twoInts('scrollTo'),
    scrollBy: twoInts('scrollBy'),
    // direction is a sign: negative asks whether it can scroll up (left), positive asks down
    // (right)
    canScrollVertically(direction) {
      requireArgs(arguments, 1, 'canScrollVertically');
      return nativeCall(this, 'canScrollVertically', [toInteger(direction, 'canScrollVertically')]);
    },
    canScrollHorizontally(direction) {
      requireArgs(arguments, 1, 'canScrollHorizontally');
      return nativeCall(this, 'canScrollHorizontally', [toInteger(direction, 'canScrollHorizontally')]);
    },
    // Fade length, pixels. Java has only a setter; read it with verticalFadingEdgeLength /
    // horizontalFadingEdgeLength
    setFadingEdgeLength(length) {
      requireArgs(arguments, 1, 'setFadingEdgeLength');
      nativeCall(this, 'setFadingEdgeLength', [toInteger(length, 'setFadingEdgeLength')]);
    },
  });

  // scroll: native actually dispatches it. Chained after View's existing subscription (click is in
  // 10-view.js)
  const viewSubscribe = View.prototype[kSubscribe];
  addMethods(View.prototype, {
    [kSubscribe](type, on) {
      if (type === 'scroll') subscribeNative(this, type, on);
      else viewSubscribe.call(this, type, on);
    },
  });

  // ---- ScrollView, HorizontalScrollView ----

  // In Java they extend FrameLayout. If the layout group defined FrameLayout they go under it,
  // otherwise under ViewGroup (the file name of the FrameLayout part sorts before this one)
  const Base = typeof globalThis.FrameLayout === 'function' ? globalThis.FrameLayout : ViewGroup;

  const scrollerMembers = {
    // When the child is shorter than the view, stretch it to the same height (the same width for
    // the horizontal one)
    isFillViewport: booleanProp('isFillViewport'),
    // When off, fullScroll / pageScroll / arrowScroll jump into place immediately, without
    // animation
    isSmoothScrollingEnabled: booleanProp('isSmoothScrollingEnabled'),
    // The most it scrolls at a time for an arrow key, pixels
    maxScrollAmount: readOnly('maxScrollAmount'),
  };
  const scrollerMethods = {
    // Animated scroll to a position, or by a distance
    smoothScrollTo: twoInts('smoothScrollTo'),
    smoothScrollBy: twoInts('smoothScrollBy'),
    // Flings with an initial velocity, pixels per second
    fling(velocity) {
      requireArgs(arguments, 1, 'fling');
      nativeCall(this, 'fling', [toInteger(velocity, 'fling')]);
    },
    fullScroll: directional('fullScroll'),
    pageScroll: directional('pageScroll'),
    arrowScroll: directional('arrowScroll'),
    // Overscroll effect color (both edges together). From Android 12 it is a stretch effect and the
    // color is unused
    setEdgeEffectColor(color) {
      requireArgs(arguments, 1, 'setEdgeEffectColor');
      nativeCall(this, 'setEdgeEffectColor', [colorArgument('setEdgeEffectColor', color)]);
    },
  };

  class ScrollView extends Base {
    constructor(context) {
      super(context);
      constructNative(this, new.target, 'ScrollView', [context]);
    }

    // Scrolls so that this descendant view becomes visible
    scrollToDescendant(child) {
      requireArgs(arguments, 1, 'scrollToDescendant');
      nativeCall(this, 'scrollToDescendant', [requireInstance(child, View, 'scrollToDescendant')]);
    }
  }
  addAccessors(ScrollView.prototype, {
    ...scrollerMembers,
    topEdgeEffectColor: colorProp('topEdgeEffectColor'),
    bottomEdgeEffectColor: colorProp('bottomEdgeEffectColor'),
  });
  addMethods(ScrollView.prototype, scrollerMethods);
  defineNativeClass('ScrollView', ScrollView);

  class HorizontalScrollView extends Base {
    constructor(context) {
      super(context);
      constructNative(this, new.target, 'HorizontalScrollView', [context]);
    }
  }
  addAccessors(HorizontalScrollView.prototype, {
    ...scrollerMembers,
    leftEdgeEffectColor: colorProp('leftEdgeEffectColor'),
    rightEdgeEffectColor: colorProp('rightEdgeEffectColor'),
  });
  addMethods(HorizontalScrollView.prototype, scrollerMethods);
  defineNativeClass('HorizontalScrollView', HorizontalScrollView);
})
