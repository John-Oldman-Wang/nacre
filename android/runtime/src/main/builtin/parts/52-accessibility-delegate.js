// Accessibility, step two: what a view is to the screen reader (its role), its checked state, the
// actions the screen reader offers on it, its screen reader focus, and the accessibilityaction /
// accessibilityfocus / accessibilityblur events. The native side is AccessibilityDelegateDomain.kt,
// which gives every view one fixed accessibility delegate when it is created.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Members are added to the existing View (10-view.js) without changing that
// file.
//
// Following the general rules for binding classes:
// - accessibilityRole, accessibilityChecked and accessibilityActions are state (JS is the source of
//   truth; writable while free, set on the native side once attached). A misspelled role or action
//   name logs a warning and leaves the value unchanged (the whole write, for the action list); a
//   list of the wrong shape throws TypeError.
// - Roles are named after WAI-ARIA roles; the four without an ARIA counterpart (togglebutton,
//   pager, scrollview, horizontalscrollview) are lowercase like the ARIA names. null keeps the
//   view's own class. Which Java class name each role stands for lives only on the native side.
// - isAccessibilityFocused is a page value (null while free); performAccessibilityAction is an
//   action (InvalidStateError while free).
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
    nativeCall,
    nativeClassCallValue,
    nativeGet,
    nativeSet,
    requireAttached,
    subscribeNative,
    toText,
    toTextOrNull,
  } = ctx;
  const { View } = globalThis;

  const hasSdk = (level) => nativeClassCallValue('@build', 'hasSdk', [level]) === true;
  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  function ignored(message) {
    console.warn('[Nacre] ' + message + ', ignored');
    return IGNORE;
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
  // label replaces what the screen reader says, null keeps its own words) and the app's own
  // ({ custom, label }, label required). Read back as a frozen copy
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
      if (action !== undefined && custom !== undefined) {
        throw new TypeError(at + ': give either action or custom, not both');
      }
      if (action !== undefined) {
        const name = enumProperty('accessibilityAction', action, at + '.action');
        if (name === IGNORE) return IGNORE;
        if (actions.has(name)) throw new TypeError(at + ': action ' + JSON.stringify(name) + ' is already in the list');
        actions.add(name);
        out.push(Object.freeze({ action: name, label: toTextOrNull(label) }));
      } else if (custom !== undefined) {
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
    apply: (standIn, value) => nativeSet(standIn, 'accessibilityActions', value.map((e) => (
      'action' in e ? ['action', e.action, e.label] : ['custom', e.custom, e.label]))),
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

  // Do a standard action as the screen reader would: accessibilityaction is dispatched on the spot
  // first; if no listener cancels it, the system does its default (click: the click listener,
  // accessibilityFocus: move the screen reader's focus here). Returns whether it was handled
  define(View.prototype, 'performAccessibilityAction', function performAccessibilityAction(action) {
    if (arguments.length < 1) {
      throw new TypeError("Failed to execute 'performAccessibilityAction' on 'View': " +
                          '1 argument required, but only 0 present.');
    }
    const name = enumArgument('accessibilityAction', action, 'performAccessibilityAction');
    return nativeCall(requireAttached(this, 'performAccessibilityAction'), 'performAccessibilityAction', [name]);
  });

  // ---- Events ----

  // The screen reader (or performAccessibilityAction) asks the view to do an action: action is the
  // standard name, or custom the app's own name; exactly one of them. Dispatched on the spot;
  // cancelable for standard actions (preventDefault() stops the system's default handling)
  defineEventClass('AccessibilityActionEvent', Event, {
    action: ['string?', null],
    custom: ['string?', null],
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
