// RecyclerView ItemDecoration: RecyclerViewItemDecoration (item offsets, per-viewType offsets,
// and declarative solid-color dividers) plus addItemDecoration / removeItemDecoration /
// invalidateItemDecorations / itemDecorations on RecyclerView.
//
// Loaded after 40-list.js; shares helpers on ctx and stores native decoration state via
// defineViewState with units: 'dp' so attaching and density changes sync automatically.
(function (ctx) {
  'use strict';

  const {
    attachedNative,
    colorArgument,
    define,
    defineViewState,
    describeValue,
    enumArgument,
    enumProperty,
    kView,
    nativeCall,
    pageOf,
    parseColor,
    px,
    requireAttached,
    toInteger,
    toText,
  } = ctx;
  const { RecyclerView } = globalThis;

  // ---- Argument conversion ----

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

  function toOptions(v, what) {
    if (v == null) return {};
    if (typeof v !== 'object' && typeof v !== 'function') {
      throw new TypeError(what + ': the options are not an object');
    }
    return v;
  }

  function isObject(v) {
    return v !== null && (typeof v === 'object' || typeof v === 'function');
  }

  function toViewTypes(v, what) {
    if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': expected an array, got ' + describeValue(v));
    }
    return Object.freeze(Array.from(v, (t) => toText(t)));
  }

  const zeroOffsets = Object.freeze({ left: 0, top: 0, right: 0, bottom: 0 });
  const emptyOffsetsByType = Object.freeze({});
  const emptyDecorations = Object.freeze([]);
  const sides = ['left', 'top', 'right', 'bottom'];

  function toOffsets(v, what) {
    if (v == null) return zeroOffsets;
    if (!isObject(v)) {
      throw new TypeError(what + ': expected an object, got ' + describeValue(v));
    }
    const out = {};
    for (const s of sides) {
      out[s] = v[s] === undefined ? 0 : toNumber(v[s], what + '.' + s);
    }
    return Object.freeze(out);
  }

  function toOffsetsByViewType(v, what) {
    if (v == null) return emptyOffsetsByType;
    if (!isObject(v)) {
      throw new TypeError(what + ': expected an object mapping view types to offsets, got ' + describeValue(v));
    }
    const out = {};
    for (const key of Object.keys(v)) {
      out[key] = toOffsets(v[key], what + '.' + key);
    }
    return Object.freeze(out);
  }

  function toDivider(v, what, inConstructor) {
    if (v == null) return null;
    if (!isObject(v)) {
      throw new TypeError(what + ': expected an object, got ' + describeValue(v));
    }
    if (v.color === undefined) {
      throw new TypeError(what + ': color is required');
    }
    let color;
    if (inConstructor) {
      colorArgument(what + '.color', v.color);
      color = toText(v.color);
    } else {
      const text = toText(v.color);
      if (parseColor(text) === null) {
        console.warn('[Nacre] ' + what + '.color: ' + JSON.stringify(text) + ' is not a valid color, ignored');
        return ctx.IGNORE;
      }
      color = text;
    }
    const thickness = v.thickness === undefined ? 1 : nonNegative(v.thickness, what + '.thickness');
    let orientation = 'vertical';
    if (v.orientation !== undefined) {
      if (inConstructor) {
        orientation = enumArgument('dividerOrientation', v.orientation, what + '.orientation');
      } else {
        orientation = enumProperty('dividerOrientation', v.orientation, what + '.orientation');
        if (orientation === ctx.IGNORE) return ctx.IGNORE;
      }
    }
    const insetStart = v.insetStart === undefined ? 0 : nonNegative(v.insetStart, what + '.insetStart');
    const insetEnd = v.insetEnd === undefined ? 0 : nonNegative(v.insetEnd, what + '.insetEnd');
    const showBeforeFirst = Boolean(v.showBeforeFirst);
    const showAfterLast = Boolean(v.showAfterLast);
    const drawOver = Boolean(v.drawOver);
    const viewTypes = v.viewTypes == null ? null : toViewTypes(v.viewTypes, what + '.viewTypes');
    return Object.freeze({
      color,
      thickness,
      orientation,
      insetStart,
      insetEnd,
      showBeforeFirst,
      showAfterLast,
      drawOver,
      viewTypes,
    });
  }

  // ---- RecyclerViewItemDecoration ----

  const decorConfigs = new WeakMap(); // decoration -> state
  const decorUsers = new WeakMap();   // decoration -> Set(RecyclerView)
  let decorSerial = 0;

  function decorConfig(d, what) {
    const c = d == null ? undefined : decorConfigs.get(d);
    if (c === undefined) throw new TypeError(what + ': Illegal invocation');
    return c;
  }

  function serializeOffsets(page, o) {
    return {
      left: px(page, o.left),
      top: px(page, o.top),
      right: px(page, o.right),
      bottom: px(page, o.bottom),
    };
  }

  function serializeDecoration(page, config) {
    const byType = {};
    for (const key of Object.keys(config.offsetsByViewType)) {
      byType[key] = serializeOffsets(page, config.offsetsByViewType[key]);
    }
    let divider = null;
    if (config.divider !== null) {
      const d = config.divider;
      divider = {
        color: parseColor(d.color),
        thickness: px(page, d.thickness),
        orientation: d.orientation,
        insetStart: px(page, d.insetStart),
        insetEnd: px(page, d.insetEnd),
        showBeforeFirst: d.showBeforeFirst,
        showAfterLast: d.showAfterLast,
        drawOver: d.drawOver,
        viewTypes: d.viewTypes === null ? null : d.viewTypes.slice(),
      };
    }
    return {
      token: config.token,
      offsets: serializeOffsets(page, config.offsets),
      offsetsByViewType: byType,
      divider,
    };
  }

  function applyDecorations(standIn, decorations, page) {
    const payload = decorations.map((d) => serializeDecoration(page, decorConfigs.get(d)));
    nativeCall(standIn, '@decorations', [payload]);
  }

  function notifyDecorUsers(decor) {
    for (const list of decorUsers.get(decor)) {
      const standIn = attachedNative(list);
      if (standIn !== null) applyDecorations(standIn, list[kDecorations], pageOf(list.activity));
    }
  }

  class RecyclerViewItemDecoration {
    constructor(options) {
      const what = new.target === RecyclerViewItemDecoration ? 'RecyclerViewItemDecoration' : new.target.name;
      const o = toOptions(options, what);
      const offsets = toOffsets(o.offsets, what + ': offsets');
      const offsetsByViewType = toOffsetsByViewType(o.offsetsByViewType, what + ': offsetsByViewType');
      const divider = toDivider(o.divider, what + ': divider', true);
      decorConfigs.set(this, {
        token: ++decorSerial,
        offsets,
        offsetsByViewType,
        divider,
      });
      decorUsers.set(this, new Set());
    }
  }

  function decorProperty(name, convert) {
    Object.defineProperty(RecyclerViewItemDecoration.prototype, name, {
      get() { return decorConfig(this, name)[name]; },
      set(v) {
        const c = decorConfig(this, name);
        const value = convert(v, name, false);
        if (value === ctx.IGNORE) return;
        c[name] = value;
        notifyDecorUsers(this);
      },
      enumerable: true,
      configurable: true,
    });
  }

  decorProperty('offsets', (v, what) => toOffsets(v, what));
  decorProperty('offsetsByViewType', (v, what) => toOffsetsByViewType(v, what));
  decorProperty('divider', (v, what, inCtor) => toDivider(v, what, inCtor));
  define(globalThis, 'RecyclerViewItemDecoration', RecyclerViewItemDecoration);

  // ---- RecyclerView decoration slot & methods ----

  const kDecorations = Symbol('itemDecorations');
  defineViewState(RecyclerView, kDecorations, {
    order: 925,
    initial: emptyDecorations,
    units: 'dp',
    convert: (v) => v,
    apply: (standIn, list, page) => applyDecorations(standIn, list, page),
  });

  function requireDecoration(v, what) {
    if (!(v instanceof RecyclerViewItemDecoration) || !decorConfigs.has(v)) {
      throw new TypeError("Failed to execute '" + what + "' on 'RecyclerView': " +
                          "parameter 1 is not of type 'RecyclerViewItemDecoration'.");
    }
    return v;
  }

  Object.defineProperty(RecyclerView.prototype, 'itemDecorations', {
    get() {
      if (this == null || this[kView] === undefined) throw new TypeError('itemDecorations: Illegal invocation');
      return this[kDecorations];
    },
    enumerable: false,
    configurable: true,
  });

  define(RecyclerView.prototype, 'addItemDecoration', function addItemDecoration(decoration, index) {
    if (this == null || this[kView] === undefined) throw new TypeError('addItemDecoration: Illegal invocation');
    requireArgs(arguments, 1, 'addItemDecoration');
    const decor = requireDecoration(decoration, 'addItemDecoration');
    const current = this[kDecorations];
    if (current.includes(decor)) {
      throw new ctx.DOMException("Failed to execute 'addItemDecoration' on 'RecyclerView': " +
                                 'the decoration is already added to this RecyclerView', 'InvalidStateError');
    }
    const max = current.length;
    const at = index === undefined ? max : toInteger(index, 'addItemDecoration');
    if (at < 0 || at > max) {
      throw new RangeError("Failed to execute 'addItemDecoration' on 'RecyclerView': index " + at +
                           ' is out of range [0, ' + max + ']');
    }
    const next = current.slice();
    next.splice(at, 0, decor);
    decorUsers.get(decor).add(this);
    this[kDecorations] = Object.freeze(next);
  });

  define(RecyclerView.prototype, 'removeItemDecoration', function removeItemDecoration(decoration) {
    if (this == null || this[kView] === undefined) throw new TypeError('removeItemDecoration: Illegal invocation');
    requireArgs(arguments, 1, 'removeItemDecoration');
    const decor = requireDecoration(decoration, 'removeItemDecoration');
    const current = this[kDecorations];
    const at = current.indexOf(decor);
    if (at < 0) {
      throw new ctx.DOMException("Failed to execute 'removeItemDecoration' on 'RecyclerView': " +
                                 'the decoration is not added to this RecyclerView', 'NotFoundError');
    }
    const next = current.slice();
    next.splice(at, 1);
    decorUsers.get(decor).delete(this);
    this[kDecorations] = Object.freeze(next);
  });

  define(RecyclerView.prototype, 'invalidateItemDecorations', function invalidateItemDecorations() {
    if (this == null || this[kView] === undefined) throw new TypeError('invalidateItemDecorations: Illegal invocation');
    const standIn = requireAttached(this, 'invalidateItemDecorations');
    nativeCall(standIn, 'invalidateItemDecorations', []);
  });
})
