// Accessibility, steps two and three: what a view is to the screen reader (its role and the role's
// description), its checked, selected and expanded state, the range of a slider or progress bar, its
// place in a collection, the actions the screen reader offers on it (adding, relabeling, removing one
// the system adds), its screen reader focus, and the accessibilityaction / accessibilityfocus /
// accessibilityblur events, with the arguments of the standard actions that take them. The native
// side is AccessibilityDelegateDomain.kt, which puts one fixed accessibility delegate on a view the
// first time one of these is used on it.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Members are added to the existing View (10-view.js) without changing that
// file.
//
// Following the general rules for binding classes:
// - All of these are state (JS is the source of truth; writable while free, set on the native side
//   once attached). A misspelled name logs a warning and leaves the value unchanged (the whole write,
//   for the action list); a value of the wrong shape throws TypeError, out of range RangeError.
// - isSelected is state the system also changes: Java's ViewGroup passes it down to its children
//   when it changes. Attached, it reads native; while free, JS does the same passing down.
// - Roles are named after WAI-ARIA roles; the four without an ARIA counterpart (togglebutton,
//   pager, scrollview, horizontalscrollview) are lowercase like the ARIA names. null keeps the
//   view's own class. Which Java class name each role stands for lives only on the native side.
// - Members an older system lacks: accessibilityExpanded (Android 16) is not on View there; the keys
//   of the collection objects (itemCount and importantForAccessibilityItemCount from Android 15, the
//   titles from 13, sortDirection from 16 QPR2) are ignored there like unknown keys and are not in
//   what is read back.
// - isAccessibilityFocused is a page value (null while free); performAccessibilityAction is an
//   action (InvalidStateError while free; its arguments are checked first).
// - performAccessibilityAction does what the screen reader would do, like the Web's click(): the
//   accessibilityaction event is dispatched on the spot first, and preventDefault() stops the
//   system's default handling.
(function (ctx) {
  'use strict';

  const {
    IGNORE,
    attachedNative,
    define,
    defineEventClass,
    defineViewState,
    describeValue,
    enumArgument,
    enumProperty,
    kSubscribe,
    kView,
    nativeCall,
    nativeClassCallValue,
    nativeGet,
    nativeSet,
    requireAttached,
    subscribeNative,
    toInteger,
    toText,
    toTextOrNull,
  } = ctx;
  const { View } = globalThis;

  const hasSdk = (level) => nativeClassCallValue('@build', 'hasSdk', [level]) === true;
  const hasItemTitles = hasSdk(33);
  const hasScrollInDirection = hasSdk(34);
  const hasCollectionCounts = hasSdk(35);
  const hasScrollAmount = hasSdk(35);
  const hasExpanded = hasSdk(36);
  const hasSortDirection = nativeClassCallValue('@accessibilityDelegate', 'hasSortDirection', []) === true;
  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  function ignored(message) {
    console.warn('[Nacre] ' + message + ', ignored');
    return IGNORE;
  }
  // A finite number, per Web IDL's double
  function toFinite(v, what) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(what + ': expected a finite number, got ' + describeValue(v));
    return n;
  }
  // A whole number that is not negative; null and undefined give fallback
  function toCount(v, what, fallback) {
    if (v == null) return fallback;
    const n = toInteger(v, what) + 0;  // -0 (from -0.5) is 0
    if (n < 0) throw new RangeError(what + ': ' + n + ' is negative');
    return n;
  }

  // ---- State on View ----
  //
  // Ordered after the first accessibility group (900–950): none of them depends on another state.

  // What the view is to the screen reader. null: whatever the view's own class says
  defineViewState(View, 'accessibilityRole', {
    order: 970,
    initial: null,
    convert: (v, what) => (v == null ? null : enumProperty('accessibilityRole', v, what)),
    apply: (standIn, value) => nativeSet(standIn, 'accessibilityRole', value),
  });

  // Whether it is checked: true, false, 'partial' (Android 16 and later) or null (not something
  // that can be checked). Booleans by truthiness; a string other than 'partial' is a mistake
  defineViewState(View, 'accessibilityChecked', {
    order: 971,
    initial: null,
    convert(v, what) {
      if (v == null) return null;
      if (typeof v === 'string') {
        if (v !== 'partial') {
          return ignored(what + ': expected true, false, "partial" or null, got ' + describeValue(v));
        }
        if (!hasSdk(36)) return ignored(what + ': "partial" needs Android 16 or later');
        return 'partial';
      }
      return Boolean(v);
    },
    apply: (standIn, value) => nativeSet(standIn, 'accessibilityChecked', value),
  });

  // The actions the screen reader offers on the view: standard ones by name ({ action, label },
  // label replaces what the screen reader says, null keeps its own words), standard ones the system
  // adds taken away ({ action, remove: true }), and the app's own ({ custom, label }, label
  // required). Read back as a frozen copy
  function convertActions(v, what) {
    const notArray = () => new TypeError(what + ': expected an array of actions, got ' + describeValue(v));
    if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') throw notArray();
    const items = Array.from(v);
    const actions = new Set();
    const customs = new Set();
    const out = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const at = what + '[' + i + ']';
      if (!isObject(item)) {
        throw new TypeError(at + ': expected an object { action, label } or { custom, label }, got ' +
                            describeValue(item));
      }
      const { action, custom, label } = item;
      const remove = Boolean(item.remove);
      if (action !== undefined && custom !== undefined) {
        throw new TypeError(at + ': give either action or custom, not both');
      }
      if (action !== undefined) {
        const name = enumProperty('accessibilityAction', action, at + '.action');
        if (name === IGNORE) return IGNORE;
        if (actions.has(name)) throw new TypeError(at + ': action ' + JSON.stringify(name) + ' is already in the list');
        actions.add(name);
        if (remove) {
          if (label != null) throw new TypeError(at + ': a removed action takes no label');
          out.push(Object.freeze({ action: name, remove: true }));
        } else {
          out.push(Object.freeze({ action: name, label: toTextOrNull(label) }));
        }
      } else if (custom !== undefined) {
        if (remove) throw new TypeError(at + ': only standard actions can be removed');
        const name = toText(custom);
        if (name === '') throw new TypeError(at + ': custom must not be empty');
        const text = toText(label);
        if (text === '') throw new TypeError(at + ': custom action ' + JSON.stringify(name) + ' needs a label');
        if (customs.has(name)) {
          throw new TypeError(at + ': custom action ' + JSON.stringify(name) + ' is already in the list');
        }
        customs.add(name);
        out.push(Object.freeze({ custom: name, label: text }));
      } else {
        throw new TypeError(at + ': give either action or custom');
      }
    }
    return Object.freeze(out);
  }
  defineViewState(View, 'accessibilityActions', {
    order: 972,
    initial: Object.freeze([]),
    convert: convertActions,
    apply: (standIn, value) => nativeSet(standIn, 'accessibilityActions', value.map((e) => {
      if ('custom' in e) return ['custom', e.custom, e.label];
      return e.remove === true ? ['remove', e.action, null] : ['action', e.action, e.label];
    })),
  });

  // What the screen reader calls the view instead of the role's own name. null: the role's name
  defineViewState(View, 'accessibilityRoleDescription', {
    order: 973,
    initial: null,
    convert: (v) => toTextOrNull(v),
    apply: (standIn, value) => nativeSet(standIn, 'accessibilityRoleDescription', value),
  });

  // The value of a slider or progress bar: { type, min, max, current }, null min / max is no
  // limit; { type: 'indeterminate' } (Android 16) has no value. Read back as a frozen copy
  function convertRange(v, what) {
    if (v == null) return null;
    if (!isObject(v)) {
      throw new TypeError(what + ': expected an object like { type, min, max, current } or null, got ' + describeValue(v));
    }
    if (v.type === undefined) throw new TypeError(what + ': type is required');
    const type = enumProperty('accessibilityRangeType', v.type, what + '.type');
    if (type === IGNORE) return IGNORE;
    if (type === 'indeterminate') {
      if (v.min != null || v.max != null || v.current != null) {
        throw new TypeError(what + ': an indeterminate range takes no min, max or current');
      }
      return Object.freeze({ type, min: null, max: null, current: null });
    }
    const min = v.min == null ? null : toFinite(v.min, what + '.min');
    const max = v.max == null ? null : toFinite(v.max, what + '.max');
    if (v.current == null) throw new TypeError(what + ': current is required');
    const current = toFinite(v.current, what + '.current');
    if (min !== null && max !== null && min > max) {
      throw new RangeError(what + ': min ' + min + ' is greater than max ' + max);
    }
    if ((min !== null && current < min) || (max !== null && current > max)) {
      throw new RangeError(what + ': current ' + current + ' is outside min ' + min + ' and max ' + max);
    }
    return Object.freeze({ type, min, max, current });
  }
  defineViewState(View, 'accessibilityRangeInfo', {
    order: 974,
    initial: null,
    convert: convertRange,
    apply: (standIn, value) => nativeSet(standIn, 'accessibilityRangeInfo',
      value === null ? null : [value.type, value.min, value.max, value.current]),
  });

  // Whether it is selected (the current tab). The system changes it too: Java's ViewGroup passes a
  // change down to every child (View.setSelected -> dispatchSetSelected), so attached it reads
  // native, and while free JS passes it down the same way: only when the value changes, and to the
  // children it has now
  defineViewState(View, 'isSelected', {
    order: 975,
    initial: false,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, 'isSelected', value),
    read: (standIn) => nativeGet(standIn, 'isSelected'),
  });
  const selected = Object.getOwnPropertyDescriptor(View.prototype, 'isSelected');
  function setSelected(view, v) {
    const st = view == null ? undefined : view[kView];
    if (st === undefined || st.activity !== null) {
      selected.set.call(view, v);
      return;
    }
    const before = selected.get.call(view);
    selected.set.call(view, v);
    const now = selected.get.call(view);
    if (now === before) return;
    for (const child of st.children) setSelected(child, now);
  }
  Object.defineProperty(View.prototype, 'isSelected', {
    get: selected.get,
    set(v) { setSelected(this, v); },
    enumerable: false,
    configurable: true,
  });

  // Whether it is expanded: true fully, 'partial' partly, false collapsed, null not something that
  // expands. Android 16 and later; older systems do not have the property
  if (hasExpanded) {
    defineViewState(View, 'accessibilityExpanded', {
      order: 976,
      initial: null,
      convert(v, what) {
        if (v == null) return null;
        if (typeof v === 'string') {
          if (v !== 'partial') {
            return ignored(what + ': expected true, false, "partial" or null, got ' + describeValue(v));
          }
          return 'partial';
        }
        return Boolean(v);
      },
      apply: (standIn, value) => nativeSet(standIn, 'accessibilityExpanded', value),
    });
  }

  // On a container: the collection its items make up. Counts are whole numbers, null not known
  function convertCollection(v, what) {
    if (v == null) return null;
    if (!isObject(v)) throw new TypeError(what + ': expected an object or null, got ' + describeValue(v));
    const rowCount = toCount(v.rowCount, what + '.rowCount', null);
    const columnCount = toCount(v.columnCount, what + '.columnCount', null);
    const isHierarchical = Boolean(v.isHierarchical);
    const selectionMode = v.selectionMode === undefined
      ? 'none' : enumProperty('accessibilitySelectionMode', v.selectionMode, what + '.selectionMode');
    if (selectionMode === IGNORE) return IGNORE;
    const out = { rowCount, columnCount, isHierarchical, selectionMode };
    if (hasCollectionCounts) {
      out.itemCount = toCount(v.itemCount, what + '.itemCount', null);
      out.importantForAccessibilityItemCount =
        toCount(v.importantForAccessibilityItemCount, what + '.importantForAccessibilityItemCount', null);
    }
    return Object.freeze(out);
  }
  defineViewState(View, 'accessibilityCollectionInfo', {
    order: 977,
    initial: null,
    convert: convertCollection,
    apply: (standIn, value) => nativeSet(standIn, 'accessibilityCollectionInfo', value === null ? null : [
      value.rowCount, value.columnCount, value.isHierarchical, value.selectionMode,
      hasCollectionCounts ? value.itemCount : null, hasCollectionCounts ? value.importantForAccessibilityItemCount : null,
    ]),
  });

  // On an item: where it is in its container's collection. Indices from 0, spans from 1
  function convertCollectionItem(v, what) {
    if (v == null) return null;
    if (!isObject(v)) throw new TypeError(what + ': expected an object or null, got ' + describeValue(v));
    const span = (x, key) => {
      if (x == null) return 1;
      const n = toInteger(x, what + '.' + key);
      if (n < 1) throw new RangeError(what + '.' + key + ': ' + n + ' is less than 1');
      return n;
    };
    const out = {
      rowIndex: toCount(v.rowIndex, what + '.rowIndex', 0),
      rowSpan: span(v.rowSpan, 'rowSpan'),
      columnIndex: toCount(v.columnIndex, what + '.columnIndex', 0),
      columnSpan: span(v.columnSpan, 'columnSpan'),
    };
    if (hasItemTitles) {
      out.rowTitle = toTextOrNull(v.rowTitle);
      out.columnTitle = toTextOrNull(v.columnTitle);
    }
    if (hasSortDirection) {
      const sort = v.sortDirection === undefined
        ? 'none' : enumProperty('accessibilitySortDirection', v.sortDirection, what + '.sortDirection');
      if (sort === IGNORE) return IGNORE;
      out.sortDirection = sort;
    }
    return Object.freeze(out);
  }
  defineViewState(View, 'accessibilityCollectionItemInfo', {
    order: 978,
    initial: null,
    convert: convertCollectionItem,
    apply: (standIn, value) => nativeSet(standIn, 'accessibilityCollectionItemInfo', value === null ? null : [
      value.rowIndex, value.rowSpan, value.columnIndex, value.columnSpan,
      hasItemTitles ? value.rowTitle : null, hasItemTitles ? value.columnTitle : null,
      hasSortDirection ? value.sortDirection : null,
    ]),
  });

  // Whether the screen reader's focus is on it now: a page value, null while free
  Object.defineProperty(View.prototype, 'isAccessibilityFocused', {
    get() {
      const standIn = attachedNative(this);
      return standIn === null ? null : nativeGet(standIn, 'isAccessibilityFocused');
    },
    enumerable: false,
    configurable: true,
  });

  // ---- The arguments of the standard actions that take them ----
  //
  // Each takes the arguments object (already an object) and gives back what goes to native, with
  // every member the action has. Lengths are dp, durations milliseconds, text positions UTF-16
  // indices. Unknown keys are ignored, as in any options object

  const P = 'performAccessibilityAction: arguments.';
  function required(a, key, action) {
    if (a[key] === undefined) throw new TypeError(P + key + ' is required for ' + JSON.stringify(action));
    return a[key];
  }
  const argumentsOf = {
    setText: (a) => ({ text: toText(required(a, 'text', 'setText')) }),
    setSelection(a) {
      if ((a.start == null) !== (a.end == null)) {
        throw new TypeError(P + 'start and arguments.end are both given or both left out');
      }
      if (a.start == null) return { start: null, end: null };
      const start = toInteger(a.start, P + 'start');
      const end = toInteger(a.end, P + 'end');
      if (start < 0 || end < 0) {
        throw new RangeError('performAccessibilityAction: ' + start + ', ' + end + ' has a negative index');
      }
      if (start > end) throw new RangeError('performAccessibilityAction: start ' + start + ' is after end ' + end);
      return { start, end };
    },
    setProgress: (a) => ({ value: toFinite(required(a, 'value', 'setProgress'), P + 'value') }),
    scrollToPosition(a) {
      if (a.row == null) required({}, 'row', 'scrollToPosition');
      return { row: toCount(a.row, P + 'row', null), column: toCount(a.column, P + 'column', null) };
    },
    moveWindow: (a) => ({
      x: toFinite(required(a, 'x', 'moveWindow'), P + 'x'),
      y: toFinite(required(a, 'y', 'moveWindow'), P + 'y'),
    }),
    nextHtmlElement: (a) => ({ element: toText(required(a, 'element', 'nextHtmlElement')) }),
    previousHtmlElement: (a) => ({ element: toText(required(a, 'element', 'previousHtmlElement')) }),
    pressAndHold: (a) => ({ duration: toCount(a.duration, P + 'duration', null) }),
  };
  for (const action of ['nextAtMovementGranularity', 'previousAtMovementGranularity']) {
    argumentsOf[action] = (a) => ({
      granularity: enumArgument('accessibilityMovementGranularity', required(a, 'granularity', action), P + 'granularity'),
      extendSelection: Boolean(a.extendSelection),
    });
  }
  if (hasScrollInDirection) {
    argumentsOf.scrollInDirection = (a) => ({
      direction: enumArgument('accessibilityScrollDirection', required(a, 'direction', 'scrollInDirection'), P + 'direction'),
    });
  }
  if (hasScrollAmount) {
    for (const action of ['scrollForward', 'scrollBackward', 'scrollUp', 'scrollDown', 'scrollLeft', 'scrollRight']) {
      argumentsOf[action] = (a) => {
        if (a.amount == null) return { amount: null };
        const amount = toFinite(a.amount, P + 'amount');
        if (amount < 0) throw new RangeError(P + 'amount: ' + amount + ' is negative');
        return { amount };
      };
    }
  }

  // Do a standard action as the screen reader would: accessibilityaction is dispatched on the spot
  // first; if no listener cancels it, the system does its default (click: the click listener,
  // accessibilityFocus: move the screen reader's focus here, setText on an editable text: change
  // the text). Returns whether it was handled
  define(View.prototype, 'performAccessibilityAction', function performAccessibilityAction(action, args) {
    if (arguments.length < 1) {
      throw new TypeError("Failed to execute 'performAccessibilityAction' on 'View': " +
                          '1 argument required, but only 0 present.');
    }
    const name = enumArgument('accessibilityAction', action, 'performAccessibilityAction');
    if (args != null && !isObject(args)) {
      throw new TypeError('performAccessibilityAction: arguments: expected an object, got ' + describeValue(args));
    }
    const take = Object.prototype.hasOwnProperty.call(argumentsOf, name) ? argumentsOf[name] : undefined;
    const given = take === undefined ? null : take(args == null ? {} : args);
    const standIn = requireAttached(this, 'performAccessibilityAction');
    return nativeCall(standIn, 'performAccessibilityAction', given === null ? [name] : [name, JSON.stringify(given)]);
  });

  // ---- Events ----

  // The screen reader (or performAccessibilityAction) asks the view to do an action: action is the
  // standard name, or custom the app's own name; exactly one of them. arguments: for the actions
  // that take them, a frozen object with their members; otherwise null. Dispatched on the spot;
  // cancelable for standard actions (preventDefault() stops the system's default handling)
  function frozenArguments(v, what) {
    if (v === null) return null;
    if (!isObject(v)) throw new TypeError(what + ' must be an object or null, got ' + describeValue(v));
    return Object.freeze(Object.assign({}, v));
  }
  defineEventClass('AccessibilityActionEvent', Event, {
    action: ['string?', null],
    custom: ['string?', null],
    arguments: [frozenArguments, null],
  }, {
    check(o, ctorName) {
      const hasAction = o.action != null;
      const hasCustom = o.custom != null;
      if (hasAction && hasCustom) {
        throw new TypeError("Failed to construct '" + ctorName + "': give either init.action or init.custom, not both");
      }
      if (!hasAction && !hasCustom) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.action or init.custom is required");
      }
    },
  });

  // These three subscribe on the native side; everything else goes to the existing one
  const delegateEvents = new Set(['accessibilityaction', 'accessibilityfocus', 'accessibilityblur']);
  const baseSubscribe = View.prototype[kSubscribe];
  define(View.prototype, kSubscribe, function (type, on) {
    if (delegateEvents.has(type)) subscribeNative(this, type, on);
    else baseSubscribe.call(this, type, on);
  });
})
