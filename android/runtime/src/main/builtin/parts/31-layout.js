// The layout group: view.layout on children (size, margins, weight, alignment, constraints); the
// layout results frame, locationInWindow / locationOnScreen and measure(); the layoutchange event;
// the states of LinearLayout, FrameLayout and ConstraintLayout themselves; ViewGroup's clipChildren
// / clipToPadding. The native side is LayoutDomain.kt in android/runtime. All lengths are dp.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Members added to the classes in 10-view.js (View, ViewGroup, LinearLayout) are added here,
// without changing that file.
//
// "How a child is placed in its parent" is written on the child (view.layout) and read by the
// parent: it is a placement state in 10-view.js; after the child is put into a parent, it is set as
// native LayoutParams according to the parent's type. Fields the parent does not read (FrameLayout
// does not read weight) are kept, and take effect once it moves under a parent that reads them.
(function (ctx) {
  'use strict';

  const {
    IGNORE,
    attachedNative,
    define,
    defineNativeClass,
    defineViewState,
    describeValue,
    dp,
    enumNames,
    kPlaceChild,
    kSubscribe,
    kView,
    nativeCall,
    nativeClassCallValue,
    nativeGet,
    nativeSet,
    pageOf,
    px,
    subscribeNative,
  } = ctx;
  const { View, ViewGroup, LinearLayout } = globalThis;

  // ---- Invalid input ----
  //
  // A misspelled name in a property position: log one warning, and the whole assignment has no
  // effect (view.layout writes several fields at once; if one name is wrong, nothing is written).
  // Nested conversions throw this, and the outermost one catches it and turns it into IGNORE
  const kIgnored = Symbol('ignored');
  function ignore(message) {
    console.warn('[Nacre] ' + message + ', ignored');
    throw kIgnored;
  }
  function guarded(convert) {
    return function (v, what) {
      try {
        return convert(v, what);
      } catch (err) {
        if (err === kIgnored) return IGNORE;
        throw err;
      }
    };
  }
  function named(table, v, what) {
    const name = String(v);
    const names = enumNames(table);
    if (!names.includes(name)) {
      ignore(what + ' has no value ' + JSON.stringify(name) + '; expected one of: ' + names.join(' / '));
    }
    return name;
  }

  // ---- Argument conversion (per Web IDL) ----

  function toNumber(v, what) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(what + ': expected a finite number, got ' + describeValue(v));
    return n;
  }
  function toNonNegative(v, what) {
    const n = toNumber(v, what);
    if (n < 0) throw new RangeError(what + ': ' + n + ' is negative');
    return n;
  }
  function toPositive(v, what) {
    const n = toNumber(v, what);
    if (n <= 0) throw new RangeError(what + ': ' + n + ' is not greater than 0');
    return n;
  }
  function toFraction(v, what) {
    const n = toNumber(v, what);
    if (n < 0 || n > 1) throw new RangeError(what + ': ' + n + ' is out of range [0, 1]');
    return n;
  }
  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const isView = (v) => v instanceof View && v[kView] !== undefined;

  // An array of names (bitmasks, Gravity). Per Web IDL's sequence: must be an iterable object;
  // strings do not count
  function toNameList(v, what) {
    if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': expected an array of names, got ' + describeValue(v));
    }
    return Array.from(v, String);
  }

  // Width / height: dp (not less than 0), wrapContent / matchParent / matchConstraint; null is the
  // parent's default. A string that is not a number is looked up as a name
  function toSize(v, what) {
    if (v == null) return null;
    if (typeof v === 'string') {
      const t = v.trim();
      if (t === '' || !Number.isFinite(Number(t))) return named('layoutSize', v, what);
    }
    return toNonNegative(v, what);
  }

  // Gravity: at most one name per direction, plus the two clipping flags. The name table is shared
  // with the text group (Gravity.kt); layout uses only start / end horizontally (following the
  // layout direction) and leaves out left / right
  const physical = ['left', 'right'];
  const gravityNames = (table) => enumNames(table).filter((name) => !physical.includes(name));
  const gravityAxes = [['horizontal', 'gravityHorizontal'], ['vertical', 'gravityVertical']];
  function toGravity(v, what) {
    const list = toNameList(v, what);
    const all = gravityNames('gravityHorizontal').concat(gravityNames('gravityVertical'), gravityNames('gravityClip'));
    const seen = {};
    for (const name of list) {
      if (!all.includes(name)) {
        ignore(what + ' has no value ' + JSON.stringify(name) + '; expected one of: ' + all.join(' / '));
      }
      for (const [axis, table] of gravityAxes) {
        if (!gravityNames(table).includes(name)) continue;
        if (seen[axis] !== undefined && seen[axis] !== name) {
          ignore(what + ': ' + JSON.stringify(seen[axis]) + ' and ' + JSON.stringify(name) + ' are both ' + axis +
                 '; give at most one per direction');
        }
        seen[axis] = name;
      }
    }
    return Object.freeze(list);
  }

  // ---- The fields of view.layout ----

  const sides = ['top', 'bottom', 'start', 'end'];
  const zeroMargin = Object.freeze({ top: 0, bottom: 0, start: 0, end: 0 });

  // Margins: a number (same on all four sides) or { top, bottom, start, end } (missing ones are 0),
  // dp, may be negative
  function toMargin(v, what) {
    if (v == null) return zeroMargin;
    if (isObject(v)) {
      const m = {};
      for (const side of sides) m[side] = v[side] === undefined ? 0 : toNumber(v[side], what + '.' + side);
      return Object.freeze(m);
    }
    const n = toNumber(v, what);
    return Object.freeze({ top: n, bottom: n, start: n, end: n });
  }

  // Constraint target: 'parent', a view (aligned to its same edge), { to, edge } (aligned to
  // another of its edges)
  const edgeChoices = {
    start: ['start', 'end'],
    end: ['start', 'end'],
    top: ['top', 'bottom'],
    bottom: ['top', 'bottom'],
    baseline: ['baseline', 'top', 'bottom'],
  };
  const edges = Object.keys(edgeChoices);

  function targetMessage(what, v) {
    return what + ' has no value ' + JSON.stringify(v) + '; expected one of: parent, a View, { to, edge }';
  }
  function toTargetView(v, what) {
    if (v === 'parent' || isView(v)) return v;
    if (typeof v === 'string') ignore(targetMessage(what, v));
    throw new TypeError(what + ': expected "parent" or a View, got ' + describeValue(v));
  }
  function toTarget(v, key) {
    const what = 'constraints.' + key;
    if (v == null) return null;
    if (v === 'parent' || isView(v)) return v;
    if (typeof v === 'string') ignore(targetMessage(what, v));
    if (!isObject(v)) throw new TypeError(what + ': expected "parent", a View or { to, edge }, got ' + describeValue(v));
    const to = toTargetView(v.to, what + '.to');
    const edge = v.edge === undefined ? key : String(v.edge);
    if (!edgeChoices[key].includes(edge)) {
      ignore(what + '.edge has no value ' + JSON.stringify(edge) + '; expected one of: ' + edgeChoices[key].join(' / '));
    }
    return Object.freeze({ to, edge });
  }

  const ratioPattern = /^\s*(?:[WHwh]\s*,\s*)?(?:\d+(?:\.\d*)?|\.\d+)(?:\s*:\s*(?:\d+(?:\.\d*)?|\.\d+))?\s*$/;
  function toRatio(v, what) {
    if (v == null) return null;
    const s = String(v);
    if (!ratioPattern.test(s)) {
      ignore(what + ': ' + JSON.stringify(s) + ' is not a ratio such as "2:1", "H,16:9" or "0.5"');
    }
    return s;
  }

  function toCircle(v, what) {
    if (v == null) return null;
    if (!isObject(v)) throw new TypeError(what + ': expected { to, radius, angle }, got ' + describeValue(v));
    return Object.freeze({
      to: toTargetView(v.to, what + '.to'),
      radius: v.radius === undefined ? 0 : toNonNegative(v.radius, what + '.radius'),
      angle: v.angle === undefined ? 0 : toNumber(v.angle, what + '.angle'),
    });
  }

  const goneSides = ['top', 'bottom', 'start', 'end', 'baseline'];
  const noGoneMargin = Object.freeze({ top: null, bottom: null, start: null, end: null, baseline: null });
  function toGoneMargin(v, what) {
    if (v == null) return noGoneMargin;
    if (!isObject(v)) throw new TypeError(what + ': expected an object, got ' + describeValue(v));
    const m = {};
    for (const side of goneSides) m[side] = v[side] == null ? null : toNumber(v[side], what + '.' + side);
    return Object.freeze(m);
  }

  const defaultConstraints = Object.freeze({
    start: null,
    end: null,
    top: null,
    bottom: null,
    baseline: null,
    horizontalBias: 0.5,
    verticalBias: 0.5,
    horizontalChainStyle: 'spread',
    verticalChainStyle: 'spread',
    horizontalWeight: null,
    verticalWeight: null,
    dimensionRatio: null,
    constrainedWidth: false,
    constrainedHeight: false,
    minWidth: 0,
    minHeight: 0,
    maxWidth: null,
    maxHeight: null,
    widthPercent: null,
    heightPercent: null,
    circle: null,
    goneMargin: noGoneMargin,
    baselineMargin: 0,
    wrapBehaviorInParent: 'included',
  });

  // A whole constraint: a dictionary per Web IDL; missing (undefined) means default, unknown keys
  // are ignored
  function toConstraints(v) {
    if (v == null) return defaultConstraints;
    if (!isObject(v)) throw new TypeError('constraints: expected an object, got ' + describeValue(v));
    const d = defaultConstraints;
    const field = (name, convert) => (v[name] === undefined ? d[name] : convert(v[name], 'constraints.' + name));
    const nullable = (convert) => (x, what) => (x === null ? null : convert(x, what));
    const c = {};
    for (const key of edges) c[key] = toTarget(v[key], key);
    c.horizontalBias = field('horizontalBias', toFraction);
    c.verticalBias = field('verticalBias', toFraction);
    c.horizontalChainStyle = field('horizontalChainStyle', (x, what) => named('chainStyle', x, what));
    c.verticalChainStyle = field('verticalChainStyle', (x, what) => named('chainStyle', x, what));
    c.horizontalWeight = field('horizontalWeight', nullable(toNonNegative));
    c.verticalWeight = field('verticalWeight', nullable(toNonNegative));
    c.dimensionRatio = field('dimensionRatio', toRatio);
    c.constrainedWidth = field('constrainedWidth', Boolean);
    c.constrainedHeight = field('constrainedHeight', Boolean);
    c.minWidth = field('minWidth', toNonNegative);
    c.minHeight = field('minHeight', toNonNegative);
    c.maxWidth = field('maxWidth', nullable(toPositive));
    c.maxHeight = field('maxHeight', nullable(toPositive));
    c.widthPercent = field('widthPercent', nullable(toNonNegative));
    c.heightPercent = field('heightPercent', nullable(toNonNegative));
    c.circle = field('circle', toCircle);
    c.goneMargin = field('goneMargin', toGoneMargin);
    c.baselineMargin = field('baselineMargin', toNumber);
    c.wrapBehaviorInParent = field('wrapBehaviorInParent', (x, what) => named('wrapBehavior', x, what));
    return Object.freeze(c);
  }

  const defaultLayout = Object.freeze({
    width: null,
    height: null,
    margin: zeroMargin,
    weight: 0,
    gravity: null,
    constraints: defaultConstraints,
  });

  const fieldConverters = {
    width: (v) => toSize(v, 'width'),
    height: (v) => toSize(v, 'height'),
    margin: (v) => toMargin(v, 'margin'),
    weight: (v) => toNonNegative(v, 'weight'),
    gravity: (v) => (v == null ? null : toGravity(v, 'gravity')),
    constraints: (v) => toConstraints(v),
  };
  const fields = Object.keys(fieldConverters);

  // A whole layout: a dictionary per Web IDL; missing means default
  function toLayout(v) {
    if (v == null) return defaultLayout;
    if (!isObject(v)) throw new TypeError('layout: expected an object, got ' + describeValue(v));
    const record = {};
    for (const name of fields) record[name] = v[name] === undefined ? defaultLayout[name] : fieldConverters[name](v[name]);
    return Object.freeze(record);
  }

  // ---- View ids: ConstraintLayout finds constraint targets by id ----
  //
  // A view put into a ConstraintLayout, or pointed at by a constraint, gets an id the first time it
  // is needed (View.generateViewId()), and the same view always keeps that one. If the target is
  // not in this ConstraintLayout it cannot be found, and the constraint has no effect.
  //
  // The id must be set before the view goes into its native parent: at the moment a child is added
  // (onViewAdded) ConstraintLayout records a table by the ids at that time, and baseline
  // constraints look up their targets in that table; it does not notice later id changes (measured:
  // set later, baseline constraints have no effect). So the id is registered as an ordinary state
  // (not placement), set on attach together with the other states before native arranges the
  // children; when issued while attached it is set on the spot
  const kViewId = Symbol('viewId');
  // Catch it here: the state name is a Symbol, so the warning in 10-view.js cannot spell its name
  function applyViewId(standIn, id) {
    try {
      nativeSet(standIn, '@id', id);
    } catch (err) {
      console.warn('[Nacre] could not set the id of a view (' + String(err) + '), skipped');
    }
  }
  defineViewState(View, kViewId, {
    order: 0,
    initial: null,  // native default is NO_ID; not set if never issued
    convert: (id) => id,
    apply: applyViewId,
  });
  const viewIdState = Object.getOwnPropertyDescriptor(View.prototype, kViewId);
  function idOf(view) {
    let id = viewIdState.get.call(view);
    if (id === null) {
      id = nativeClassCallValue('@layout', 'viewId', []);
      viewIdState.set.call(view, id);
    }
    return id;
  }
  // The accessibility group (44-accessibility.js) also uses this id when pointing at another view:
  // a view has only one id
  ctx.viewIdOf = idOf;

  // ---- Set on native ----
  //
  // Only the parent in JS reads it: an activity's contentView has no parent and is not set (the
  // system makes it fill the activity). Lengths are converted to pixels, constraint targets to ids

  const anchorFields = {
    start: { start: 'startToStart', end: 'startToEnd' },
    end: { start: 'endToStart', end: 'endToEnd' },
    top: { top: 'topToTop', bottom: 'topToBottom' },
    bottom: { top: 'bottomToTop', bottom: 'bottomToBottom' },
    baseline: { baseline: 'baselineToBaseline', top: 'baselineToTop', bottom: 'baselineToBottom' },
  };

  // Convert the target to what native accepts: the parent (written as 'parent' or as the parent
  // itself) is 'parent'; pointing at itself counts as not written
  function targetOut(to, view, parent) {
    if (to === 'parent' || to === parent) return 'parent';
    if (to === view) return null;
    return idOf(to);
  }

  function constraintsOut(page, c, view, parent) {
    const anchors = {};
    for (const key of edges) {
      const t = c[key];
      if (t === null) continue;
      const plain = t === 'parent' || isView(t);
      const id = targetOut(plain ? t : t.to, view, parent);
      if (id !== null) anchors[anchorFields[key][plain ? key : t.edge]] = id;
    }
    const lengthOrNull = (n) => (n === null ? null : px(page, n));
    let circle = null;
    if (c.circle !== null) {
      const id = targetOut(c.circle.to, view, parent);
      if (id !== null) circle = [id, px(page, c.circle.radius), c.circle.angle];
    }
    return {
      anchors,
      horizontalBias: c.horizontalBias,
      verticalBias: c.verticalBias,
      horizontalChainStyle: c.horizontalChainStyle,
      verticalChainStyle: c.verticalChainStyle,
      horizontalWeight: c.horizontalWeight,
      verticalWeight: c.verticalWeight,
      dimensionRatio: c.dimensionRatio,
      constrainedWidth: c.constrainedWidth,
      constrainedHeight: c.constrainedHeight,
      minWidth: px(page, c.minWidth),
      minHeight: px(page, c.minHeight),
      maxWidth: lengthOrNull(c.maxWidth),
      maxHeight: lengthOrNull(c.maxHeight),
      widthPercent: c.widthPercent,
      heightPercent: c.heightPercent,
      circle,
      goneMargin: goneSides.map((side) => lengthOrNull(c.goneMargin[side])),
      baselineMargin: px(page, c.baselineMargin),
      wrapBehaviorInParent: c.wrapBehaviorInParent,
    };
  }

  function applyLayout(standIn, record, page, view) {
    const parent = view.parent;
    if (parent === null) return;
    const inConstraint = parent instanceof ConstraintLayout;
    // matchConstraint is only accepted by ConstraintLayout; under other parents it is treated as
    // null (the parent's default)
    const sizeOut = (v) => (typeof v === 'number' ? px(page, v) : v === 'matchConstraint' && !inConstraint ? null : v);
    const m = record.margin;
    const spec = {
      width: sizeOut(record.width),
      height: sizeOut(record.height),
      margin: [m.start, m.top, m.end, m.bottom].map((n) => px(page, n)),
      weight: record.weight,
      gravity: record.gravity,
    };
    if (inConstraint) spec.constraints = constraintsOut(page, record.constraints, view, parent);
    // Containers whose children the system places itself (lists): native children cannot have
    // their LayoutParams replaced (the system keeps things in them), so hand it over to be edited
    // in place
    if (typeof parent[kPlaceChild] === 'function') {
      parent[kPlaceChild](standIn, spec, view);
      return;
    }
    nativeCall(standIn, '@layout', [spec]);
  }

  // Registered as a placement state: set on native by 10-view.js after being put into a parent; a
  // write while attached is set on the spot
  defineViewState(View, 'layout', {
    order: 0,
    initial: defaultLayout,
    units: 'dp',
    placement: true,
    convert: (record) => record,  // the setter below has already converted it
    apply: applyLayout,
  });
  const layoutState = Object.getOwnPropertyDescriptor(View.prototype, 'layout');
  const recordOf = (view) => layoutState.get.call(view);

  // Write once: convert (a misspelled name is IGNORE), then hand to the registered state (set on
  // native on the spot while attached)
  function writeLayout(view, makeRecord) {
    let record;
    try {
      record = makeRecord();
    } catch (err) {
      if (err === kIgnored) return;
      throw err;
    }
    layoutState.set.call(view, record);
  }

  // The live object view.layout returns: one per view, reading and writing that view's current
  // layout, used like el.style
  const kInternal = Symbol('internal');
  class ViewLayout {
    #view;
    constructor(token, view) {
      if (token !== kInternal) throw new TypeError('Illegal constructor');
      this.#view = view;
    }
    static view(layout) { return layout.#view; }
  }
  for (const name of fields) {
    Object.defineProperty(ViewLayout.prototype, name, {
      get() { return recordOf(ViewLayout.view(this))[name]; },
      set(v) {
        const view = ViewLayout.view(this);
        writeLayout(view, () => Object.freeze({ ...recordOf(view), [name]: fieldConverters[name](v) }));
      },
      enumerable: true,
      configurable: true,
    });
  }

  const liveLayouts = new WeakMap();
  Object.defineProperty(View.prototype, 'layout', {
    get() {
      recordOf(this);  // throws TypeError if not a view
      let live = liveLayouts.get(this);
      if (live === undefined) {
        live = new ViewLayout(kInternal, this);
        liveLayouts.set(this, live);
      }
      return live;
    },
    // Writing the whole thing: missing fields go back to their defaults
    set(v) {
      recordOf(this);
      writeLayout(this, () => toLayout(v));
    },
    enumerable: false,
    configurable: true,
  });

  // ---- Layout values: the results of layout, dp. null while free or before the first layout ----

  function pageValue(view, name) {
    const standIn = attachedNative(view);
    if (standIn === null) return null;
    const raw = nativeGet(standIn, name);
    if (raw === null) return null;
    return { page: pageOf(view.activity), raw };
  }

  // Position and size relative to the parent
  Object.defineProperty(View.prototype, 'frame', {
    get() {
      const got = pageValue(this, '@frame');
      if (got === null) return null;
      const [x, y, width, height] = got.raw.map((n) => dp(got.page, n));
      return Object.freeze({ x, y, width, height });
    },
    enumerable: false,
    configurable: true,
  });
  for (const [name, nativeName] of [['locationInWindow', '@locationInWindow'], ['locationOnScreen', '@locationOnScreen']]) {
    Object.defineProperty(View.prototype, name, {
      get() {
        const got = pageValue(this, nativeName);
        if (got === null) return null;
        return Object.freeze({ x: dp(got.page, got.raw[0]), y: dp(got.page, got.raw[1]) });
      },
      enumerable: false,
      configurable: true,
    });
  }

  // Measure once under the given conditions: width / height means exactly this size, maxWidth /
  // maxHeight means at most this size, neither means unlimited. Returns the measured { width,
  // height }; null while free. Arguments are checked on the spot even while free
  function measureAxis(o, exact, max) {
    const e = o[exact] == null ? null : toNonNegative(o[exact], 'measure: ' + exact);
    const m = o[max] == null ? null : toNonNegative(o[max], 'measure: ' + max);
    if (e !== null && m !== null) {
      throw new TypeError("Failed to execute 'measure' on 'View': give " + exact + ' or ' + max + ', not both');
    }
    return e !== null ? ['exactly', e] : m !== null ? ['atMost', m] : ['unspecified', 0];
  }
  define(View.prototype, 'measure', function measure(options) {
    if (options != null && !isObject(options)) {
      throw new TypeError("Failed to execute 'measure' on 'View': parameter 1 is not of type 'object'.");
    }
    const o = options == null ? {} : options;
    const width = measureAxis(o, 'width', 'maxWidth');
    const height = measureAxis(o, 'height', 'maxHeight');
    const standIn = attachedNative(this);
    if (standIn === null) return null;
    const page = pageOf(this.activity);
    const [w, h] = nativeCall(standIn, '@measure', [width[0], px(page, width[1]), height[0], px(page, height[1])]);
    return Object.freeze({ width: dp(page, w), height: dp(page, h) });
  });

  // ---- layoutchange: position or size changed; next turn, no data (read frame for position) ----
  //
  // Chained after the existing subscription: layoutchange is reported to native, everything else
  // goes to the original one
  const subscribeBefore = View.prototype[kSubscribe];
  View.prototype[kSubscribe] = function (type, on) {
    if (type === 'layoutchange') subscribeNative(this, type, on);
    else subscribeBefore.call(this, type, on);
  };

  // ---- Each class's own states (defaults are Android's values without system styling) ----

  const boolState = (Cls, name, initial, order) => defineViewState(Cls, name, {
    order,
    initial,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, name, value),
  });
  const lengthState = (Cls, name, order, nullable) => defineViewState(Cls, name, {
    order,
    initial: nullable ? null : 0,
    units: 'dp',
    convert: (v, what) => (nullable && v == null ? null : (nullable ? toPositive : toNonNegative)(v, what)),
    apply: (standIn, value, page) => nativeSet(standIn, name, value === null ? null : px(page, value)),
  });

  // View: minimum size (at least this big with wrapContent)
  lengthState(View, 'minimumWidth', 200, false);
  lengthState(View, 'minimumHeight', 200, false);

  // ViewGroup: whether children extending past its bounds or into its padding are clipped
  boolState(ViewGroup, 'clipChildren', true, 150);
  boolState(ViewGroup, 'clipToPadding', true, 150);

  // LinearLayout
  defineViewState(LinearLayout, 'gravity', {
    order: 110,
    initial: Object.freeze(['start', 'top']),
    convert: guarded((v, what) => toGravity(v, what)),
    apply: (standIn, value) => nativeSet(standIn, 'gravity', value),
  });
  defineViewState(LinearLayout, 'weightSum', {
    order: 110,
    initial: null,
    convert: (v, what) => (v == null ? null : toPositive(v, what)),
    apply: (standIn, value) => nativeSet(standIn, 'weightSum', value),
  });
  boolState(LinearLayout, 'isBaselineAligned', true, 110);
  boolState(LinearLayout, 'isMeasureWithLargestChildEnabled', false, 110);
  defineViewState(LinearLayout, 'showDividers', {
    order: 110,
    initial: Object.freeze([]),
    convert: guarded((v, what) => Object.freeze(toNameList(v, what).map((name) => named('showDividers', name, what)))),
    apply: (standIn, value) => nativeSet(standIn, 'showDividers', value),
  });
  lengthState(LinearLayout, 'dividerPadding', 110, false);

  // Orientation changed: children whose width / height were never written switch to the new
  // orientation's defaults (vertical is matchParent × wrapContent, horizontal is wrapContent ×
  // wrapContent). Java only gives the defaults once, at addView; this resets them per "null is the
  // parent's default"
  const orientationState = Object.getOwnPropertyDescriptor(LinearLayout.prototype, 'orientation');
  Object.defineProperty(LinearLayout.prototype, 'orientation', {
    get: orientationState.get,
    set(v) {
      const before = orientationState.get.call(this);
      orientationState.set.call(this, v);
      if (orientationState.get.call(this) === before || attachedNative(this) === null) return;
      const page = pageOf(this.activity);
      for (const child of this.children) {
        const record = recordOf(child);
        if (record.width === null || record.height === null) applyLayout(child[kView].standIn, record, page, child);
      }
    },
    enumerable: false,
    configurable: true,
  });

  // ---- FrameLayout ----

  class FrameLayout extends ViewGroup {}
  defineNativeClass('FrameLayout', FrameLayout);
  // Measure children even when they are gone
  boolState(FrameLayout, 'measureAllChildren', false, 110);

  // ---- ConstraintLayout (AndroidX) ----

  class ConstraintLayout extends ViewGroup {
    // Issue the id before adding (see "View ids" above). If it already has a stand-in, set it on
    // native on the spot: when an attached view moves in, the basic addView does not set the states
    // again; the id may also have been issued partway through attaching the whole tree (not yet
    // counted as attached at that point, so only recorded in JS)
    addView(child) {
      if (isView(child)) {
        const id = idOf(child);
        const standIn = child[kView].standIn;
        if (standIn !== null) applyViewId(standIn, id);
      }
      return super.addView(...arguments);
    }
  }
  defineNativeClass('ConstraintLayout', ConstraintLayout);
  // Minimum and maximum size when it is itself wrapContent; a null maximum means unlimited
  lengthState(ConstraintLayout, 'minWidth', 110, false);
  lengthState(ConstraintLayout, 'minHeight', 110, false);
  lengthState(ConstraintLayout, 'maxWidth', 110, true);
  lengthState(ConstraintLayout, 'maxHeight', 110, true);

  Object.assign(ctx, { toGravity: guarded((v, what) => toGravity(v, what)) });
})
