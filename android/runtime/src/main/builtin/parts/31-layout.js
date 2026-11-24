// The layout group: the ViewGroup.LayoutParams family, LinearLayout's members, FrameLayout,
// ConstraintLayout, the members on View that read layout results, ViewGroup's hierarchy operations,
// the layoutchange event. The native side is LayoutDomain.kt in android/runtime. All units are
// pixels, as in Android.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Members added to the classes in 10-view.js (View, ViewGroup, LinearLayout) are added here,
// without changing that file. addView is replaced here with one that accepts every overload.
(function (ctx) {
  'use strict';

  const {
    Event,
    constructNative,
    define,
    defineEventClass,
    defineNativeClass,
    describeValue,
    disown,
    kHandle,
    kSubscribe,
    nativeCall,
    nativeCallObject,
    nativeClassCallValue,
    nativeClassNames,
    nativeGet,
    nativeSet,
    own,
    ownOne,
    requireInstance,
    subscribeNative,
    toInteger,
    toTextOrNull,
  } = ctx;
  const { View, ViewGroup, LinearLayout } = globalThis;

  // ---- Argument conversion (per Web IDL) ----

  function toNumber(v, where) {
    const n = Number(v);
    if (!Number.isFinite(n)) {
      throw new TypeError(where + ': expected a finite number, got ' + describeValue(v));
    }
    return n;
  }

  // Width / height: pixels not less than 0, or a name (matchParent / wrapContent /
  // matchConstraint). Native checks whether the name is valid; this side keeps no name table
  function toDimension(v, where) {
    if (typeof v === 'string') {
      const t = v.trim();
      if (t === '' || !Number.isFinite(Number(t))) return v;
      v = Number(t);
    }
    const n = toInteger(v, where);
    if (n < 0) {
      throw new RangeError(where + ': ' + n + ' is negative; give a size in pixels, ' +
                           'or a name such as "matchParent" / "wrapContent"');
    }
    return n;
  }

  // Bitmasks (Gravity, showDividers): arrays of strings. A single string is not treated as an array
  function toNameList(v, where) {
    if (v == null || typeof v === 'string' || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(where + ': expected an array of names, got ' + describeValue(v));
    }
    return Array.from(v, String);
  }

  // Constraint target: a view's id or 'parent'; null means not set
  function toAnchor(v, where) {
    if (v == null) return null;
    if (typeof v === 'string') {
      const t = v.trim();
      if (t === '' || !Number.isFinite(Number(t))) return v;
    }
    return toInteger(v, where);
  }

  // ---- Helpers for adding members to prototypes ----

  function getter(Cls, name, get, set) {
    Object.defineProperty(Cls.prototype, name, { get, set, enumerable: false, configurable: true });
  }
  const readOnly = (Cls, name) => getter(Cls, name, function () { return nativeGet(this, name); });
  const intProp = (Cls, name) => getter(Cls, name,
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, toInteger(v, name)); });
  const numberProp = (Cls, name) => getter(Cls, name,
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, toNumber(v, name)); });
  const boolProp = (Cls, name) => getter(Cls, name,
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, Boolean(v)); });
  // Nullable: null / undefined means "not set"
  const nullableIntProp = (Cls, name) => getter(Cls, name,
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, v == null ? null : toInteger(v, name)); });
  const nullableNumberProp = (Cls, name) => getter(Cls, name,
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, v == null ? null : toNumber(v, name)); });
  const enumProp = (Cls, name) => getter(Cls, name,
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, String(v)); });
  const method = (Cls, name, fn) => define(Cls.prototype, name, fn);

  function requireArgs(name, given, count) {
    if (given < count) {
      throw new TypeError("Failed to execute '" + name + "': " + count + ' argument' +
                          (count > 1 ? 's' : '') + ' required, but only ' + given + ' present.');
    }
  }

  // ---- Nested classes: LinearLayout.LayoutParams hangs on its outer class, not on the global ----
  //
  // defineNativeClass also puts the class on the global object (with a dot in its name); it is
  // removed here and then attached as a static member
  function defineNested(Outer, name, Cls) {
    const fullName = Outer.name + '.' + name;
    defineNativeClass(fullName, Cls);
    delete globalThis[fullName];
    define(Outer, name, Cls);
  }

  // The native class nearest to cls on the prototype chain
  function nearestNative(cls) {
    let c = cls;
    while (typeof c === 'function' && !nativeClassNames.has(c)) c = Object.getPrototypeOf(c);
    return typeof c === 'function' ? c : undefined;
  }

  // LayoutParams constructors: (width, height[, third]) or (the LayoutParams to copy). Every level
  // of the constructor chain calls this once, and only the level nearest to new.target actually
  // creates it
  function constructParams(wrapper, newTarget, Cls, args, third) {
    if (nearestNative(newTarget) !== Cls) return;
    const name = nativeClassNames.get(Cls);
    const where = 'new ' + name;
    if (args.length === 1 && args[0] instanceof LayoutParams && args[0][kHandle] !== undefined) {
      constructNative(wrapper, newTarget, name, [args[0]]);
      return;
    }
    if (args.length < 2) {
      throw new TypeError("Failed to construct '" + name + "': 2 arguments (width, height) or " +
                          '1 LayoutParams to copy required, but only ' + args.length + ' present.');
    }
    const values = [toDimension(args[0], where), toDimension(args[1], where)];
    if (third !== undefined && args.length > 2 && args[2] !== undefined) values.push(third(args[2], where));
    constructNative(wrapper, newTarget, name, values);
  }

  // ---- The ViewGroup.LayoutParams family ----
  //
  // They are wrappers of native objects: what is written to the view is the same object. Changing a
  // field does not re-lay out by itself; call view.requestLayout(), or assign view.layoutParams
  // again (as on Android)

  class LayoutParams {
    constructor(...args) { constructParams(this, new.target, LayoutParams, args); }
  }
  defineNested(ViewGroup, 'LayoutParams', LayoutParams);
  for (const name of ['width', 'height']) {
    getter(LayoutParams, name,
      function () { return nativeGet(this, name); },
      function (v) { nativeSet(this, name, toDimension(v, name)); });
  }

  class MarginLayoutParams extends LayoutParams {
    constructor(...args) {
      super(...args);
      constructParams(this, new.target, MarginLayoutParams, args);
    }
    setMargins(left, top, right, bottom) {
      requireArgs('setMargins', arguments.length, 4);
      const values = [toInteger(left, 'setMargins'), toInteger(top, 'setMargins'),
                      toInteger(right, 'setMargins'), toInteger(bottom, 'setMargins')];
      nativeCall(this, 'setMargins', values);
    }
  }
  defineNested(ViewGroup, 'MarginLayoutParams', MarginLayoutParams);
  for (const name of ['leftMargin', 'topMargin', 'rightMargin', 'bottomMargin', 'marginStart', 'marginEnd']) {
    intProp(MarginLayoutParams, name);
  }
  readOnly(MarginLayoutParams, 'isMarginRelative');

  // gravity: an array of strings; null means not specified (follows the layout's own gravity)
  function gravityProp(Cls) {
    getter(Cls, 'gravity',
      function () { return nativeGet(this, 'gravity'); },
      function (v) { nativeSet(this, 'gravity', v == null ? null : toNameList(v, 'gravity')); });
  }

  class LinearLayoutParams extends MarginLayoutParams {
    constructor(...args) {
      super(...args);
      constructParams(this, new.target, LinearLayoutParams, args, (w, where) => toNumber(w, where));
    }
  }
  Object.defineProperty(LinearLayoutParams, 'name', { value: 'LayoutParams' });
  defineNested(LinearLayout, 'LayoutParams', LinearLayoutParams);
  numberProp(LinearLayoutParams, 'weight');
  gravityProp(LinearLayoutParams);

  // ---- View: reading layout results, params, id, measuring ----

  for (const name of ['left', 'top', 'right', 'bottom', 'width', 'height', 'measuredWidth', 'measuredHeight',
                      'isLaidOut', 'isLayoutRequested']) {
    readOnly(View, name);
  }
  intProp(View, 'minimumWidth');
  intProp(View, 'minimumHeight');
  nullableIntProp(View, 'id');

  getter(View, 'layoutParams',
    function () { return nativeCallObject(this, 'getLayoutParams', []); },
    function (params) {
      requireInstance(params, LayoutParams, 'layoutParams');
      nativeCall(this, '@setLayoutParams', [params]);
      own(this, 'layoutParams', params);
    });

  // Parent view. What sits above the outermost view belongs to the system and is not a view, so
  // this gives null
  getter(View, 'parent', function () { return nativeCallObject(this, 'getParent', []); });

  method(View, 'measure', function measure(widthMeasureSpec, heightMeasureSpec) {
    requireArgs('measure', arguments.length, 2);
    nativeCall(this, 'measure', [toInteger(widthMeasureSpec, 'measure'), toInteger(heightMeasureSpec, 'measure')]);
  });
  method(View, 'requestLayout', function requestLayout() { nativeCall(this, 'requestLayout', []); });
  method(View, 'forceLayout', function forceLayout() { nativeCall(this, 'forceLayout', []); });
  method(View, 'getLocationOnScreen', function getLocationOnScreen() {
    return nativeCall(this, 'getLocationOnScreen', []);
  });
  method(View, 'getLocationInWindow', function getLocationInWindow() {
    return nativeCall(this, 'getLocationInWindow', []);
  });

  define(View, 'generateViewId', function generateViewId() {
    return nativeClassCallValue('View', 'generateViewId', []);
  });

  // Measure spec: one integer holding both a size and a mode. Only these three static methods; not
  // a class
  const kMaxSpecSize = (1 << 30) - 1;
  define(View, 'MeasureSpec', Object.freeze({
    makeMeasureSpec(size, mode) {
      requireArgs('makeMeasureSpec', arguments.length, 2);
      const n = toInteger(size, 'makeMeasureSpec');
      if (n < 0 || n > kMaxSpecSize) {
        throw new RangeError('makeMeasureSpec: size ' + n + ' is out of range [0, ' + kMaxSpecSize + ']');
      }
      return nativeClassCallValue('View.MeasureSpec', 'makeMeasureSpec', [n, String(mode)]);
    },
    getMode(measureSpec) {
      return nativeClassCallValue('View.MeasureSpec', 'getMode', [toInteger(measureSpec, 'getMode')]);
    },
    getSize(measureSpec) {
      return nativeClassCallValue('View.MeasureSpec', 'getSize', [toInteger(measureSpec, 'getSize')]);
    },
  }));

  // ---- Layout change events ----

  defineEventClass('LayoutChangeEvent', Event, {
    left: ['integer', 0], top: ['integer', 0], right: ['integer', 0], bottom: ['integer', 0],
    oldLeft: ['integer', 0], oldTop: ['integer', 0], oldRight: ['integer', 0], oldBottom: ['integer', 0],
  });

  // Chained after the existing subscription: layoutchange is reported to native, everything else
  // goes to the original one
  const subscribeBefore = View.prototype[kSubscribe];
  View.prototype[kSubscribe] = function (type, on) {
    if (type === 'layoutchange') subscribeNative(this, type, on);
    else subscribeBefore.call(this, type, on);
  };

  // ---- ViewGroup: hierarchy operations ----
  //
  // A parent holds its children (the children edge); a view holds its params (the layoutParams
  // edge)

  // Five forms: (child), (child, index), (child, params), (child, width, height), (child, index,
  // params)
  method(ViewGroup, 'addView', function addView(child, a, b) {
    requireArgs('addView', arguments.length, 1);
    requireInstance(child, View, 'addView');
    let withParams = false;
    if (arguments.length < 2 || a === undefined) {
      nativeCall(this, 'addView', [child]);
    } else if (arguments.length < 3 || b === undefined) {
      if (a instanceof LayoutParams) {
        requireInstance(a, LayoutParams, 'addView');
        nativeCall(this, 'addView@params', [child, a]);
        withParams = true;
      } else {
        nativeCall(this, 'addView@index', [child, toInteger(a, 'addView')]);
      }
    } else if (b instanceof LayoutParams) {
      requireInstance(b, LayoutParams, 'addView');
      nativeCall(this, 'addView@indexParams', [child, toInteger(a, 'addView'), b]);
      withParams = true;
    } else {
      nativeCall(this, 'addView@size', [child, toDimension(a, 'addView'), toDimension(b, 'addView')]);
    }
    ownOne(this, 'children', child);
    // When the type is wrong the system swaps in a new one; what is held is the one it actually
    // uses
    if (withParams) own(child, 'layoutParams', nativeCallObject(child, 'getLayoutParams', []));
  });

  method(ViewGroup, 'removeView', function removeView(view) {
    requireInstance(view, View, 'removeView');
    nativeCall(this, 'removeView', [view]);
    disown(this, 'children', view);
  });
  method(ViewGroup, 'removeViewAt', function removeViewAt(index) {
    const i = toInteger(index, 'removeViewAt');
    const child = this.getChildAt(i);
    nativeCall(this, 'removeViewAt', [i]);
    if (child !== null) disown(this, 'children', child);
  });
  method(ViewGroup, 'removeViews', function removeViews(start, count) {
    requireArgs('removeViews', arguments.length, 2);
    const s = toInteger(start, 'removeViews');
    const n = toInteger(count, 'removeViews');
    const removed = [];
    for (let i = s; i < s + n; i++) removed.push(this.getChildAt(i));
    nativeCall(this, 'removeViews', [s, n]);
    for (const child of removed) if (child !== null) disown(this, 'children', child);
  });
  method(ViewGroup, 'removeAllViews', function removeAllViews() {
    nativeCall(this, 'removeAllViews', []);
    own(this, 'children', null);
  });
  method(ViewGroup, 'indexOfChild', function indexOfChild(view) {
    requireInstance(view, View, 'indexOfChild');
    return nativeCall(this, 'indexOfChild', [view]);
  });
  method(ViewGroup, 'bringChildToFront', function bringChildToFront(view) {
    requireInstance(view, View, 'bringChildToFront');
    nativeCall(this, 'bringChildToFront', [view]);
  });
  method(ViewGroup, 'updateViewLayout', function updateViewLayout(view, params) {
    requireArgs('updateViewLayout', arguments.length, 2);
    requireInstance(view, View, 'updateViewLayout');
    requireInstance(params, LayoutParams, 'updateViewLayout');
    nativeCall(this, 'updateViewLayout', [view, params]);
    own(view, 'layoutParams', params);
  });

  // ---- LinearLayout ----

  enumProp(LinearLayout, 'orientation');
  getter(LinearLayout, 'gravity',
    function () { return nativeGet(this, 'gravity'); },
    function (v) { nativeSet(this, 'gravity', toNameList(v, 'gravity')); });
  method(LinearLayout, 'setHorizontalGravity', function setHorizontalGravity(gravity) {
    requireArgs('setHorizontalGravity', arguments.length, 1);
    nativeCall(this, 'setHorizontalGravity', [toNameList(gravity, 'setHorizontalGravity')]);
  });
  method(LinearLayout, 'setVerticalGravity', function setVerticalGravity(gravity) {
    requireArgs('setVerticalGravity', arguments.length, 1);
    nativeCall(this, 'setVerticalGravity', [toNameList(gravity, 'setVerticalGravity')]);
  });
  numberProp(LinearLayout, 'weightSum');
  boolProp(LinearLayout, 'isBaselineAligned');
  intProp(LinearLayout, 'baselineAlignedChildIndex');
  boolProp(LinearLayout, 'isMeasureWithLargestChildEnabled');
  getter(LinearLayout, 'showDividers',
    function () { return nativeGet(this, 'showDividers'); },
    function (v) { nativeSet(this, 'showDividers', toNameList(v, 'showDividers')); });
  intProp(LinearLayout, 'dividerPadding');

  // ---- FrameLayout ----

  class FrameLayout extends ViewGroup {
    constructor(context) {
      super(context);
      constructNative(this, new.target, 'FrameLayout', [context]);
    }
  }
  defineNativeClass('FrameLayout', FrameLayout);
  boolProp(FrameLayout, 'measureAllChildren');

  class FrameLayoutParams extends MarginLayoutParams {
    constructor(...args) {
      super(...args);
      constructParams(this, new.target, FrameLayoutParams, args, (g, where) => toNameList(g, where));
    }
  }
  Object.defineProperty(FrameLayoutParams, 'name', { value: 'LayoutParams' });
  defineNested(FrameLayout, 'LayoutParams', FrameLayoutParams);
  gravityProp(FrameLayoutParams);

  // ---- ConstraintLayout (AndroidX) ----

  class ConstraintLayout extends ViewGroup {
    constructor(context) {
      super(context);
      constructNative(this, new.target, 'ConstraintLayout', [context]);
    }
  }
  defineNativeClass('ConstraintLayout', ConstraintLayout);
  for (const name of ['minWidth', 'minHeight', 'maxWidth', 'maxHeight']) intProp(ConstraintLayout, name);

  // Constraints are written on the params' fields (ConstraintSet is not bound): pointing to another
  // view uses its id; pointing to the parent is 'parent'
  class ConstraintLayoutParams extends MarginLayoutParams {
    constructor(...args) {
      super(...args);
      constructParams(this, new.target, ConstraintLayoutParams, args);
    }
  }
  Object.defineProperty(ConstraintLayoutParams, 'name', { value: 'LayoutParams' });
  defineNested(ConstraintLayout, 'LayoutParams', ConstraintLayoutParams);
  for (const name of ['leftToLeft', 'leftToRight', 'rightToLeft', 'rightToRight', 'topToTop', 'topToBottom',
                      'bottomToTop', 'bottomToBottom', 'baselineToBaseline', 'baselineToTop', 'baselineToBottom',
                      'startToEnd', 'startToStart', 'endToStart', 'endToEnd', 'circleConstraint']) {
    getter(ConstraintLayoutParams, name,
      function () { return nativeGet(this, name); },
      function (v) { nativeSet(this, name, toAnchor(v, name)); });
  }
  for (const name of ['circleRadius', 'baselineMargin', 'matchConstraintMinWidth', 'matchConstraintMinHeight',
                      'matchConstraintMaxWidth', 'matchConstraintMaxHeight']) {
    intProp(ConstraintLayoutParams, name);
  }
  for (const name of ['goneLeftMargin', 'goneTopMargin', 'goneRightMargin', 'goneBottomMargin',
                      'goneStartMargin', 'goneEndMargin', 'goneBaselineMargin']) {
    nullableIntProp(ConstraintLayoutParams, name);
  }
  for (const name of ['horizontalBias', 'verticalBias', 'circleAngle', 'matchConstraintPercentWidth',
                      'matchConstraintPercentHeight']) {
    numberProp(ConstraintLayoutParams, name);
  }
  nullableNumberProp(ConstraintLayoutParams, 'horizontalWeight');
  nullableNumberProp(ConstraintLayoutParams, 'verticalWeight');
  boolProp(ConstraintLayoutParams, 'constrainedWidth');
  boolProp(ConstraintLayoutParams, 'constrainedHeight');
  getter(ConstraintLayoutParams, 'dimensionRatio',
    function () { return nativeGet(this, 'dimensionRatio'); },
    function (v) { nativeSet(this, 'dimensionRatio', toTextOrNull(v)); });
  for (const name of ['horizontalChainStyle', 'verticalChainStyle', 'matchConstraintDefaultWidth',
                      'matchConstraintDefaultHeight', 'wrapBehaviorInParent']) {
    enumProp(ConstraintLayoutParams, name);
  }
})
