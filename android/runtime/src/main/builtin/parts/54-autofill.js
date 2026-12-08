// Autofill: what a password manager or another autofill service needs to recognize a form. View's
// autofillHints and importantForAutofill, and activity.autofillManager (AutofillManager). The
// native side is AutofillDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Members are added to the existing View (10-view.js) and Activity without
// changing those files.
//
// - autofillHints is state: a list of non-empty strings, read back as a frozen copy. Java's
//   AUTOFILL_HINT_* constants are plain strings, and services also understand others (the
//   androidx.autofill ones, their own), so any non-empty string is taken; not a list, or an empty
//   string in it, throws TypeError.
// - importantForAutofill is state: an enum (Java's IMPORTANT_FOR_AUTOFILL_*); a misspelled name logs
//   a warning and leaves the value as it was.
// - autofillManager is one per activity and cannot be constructed. Its three readings come from
//   the system while the activity lives and are kept when it is destroyed; the actions (commit,
//   cancel, requestAutofill) then throw InvalidStateError. requestAutofill also throws
//   InvalidStateError for a view that is not attached to this activity.
(function (ctx) {
  'use strict';

  const {
    Activity,
    defineNativeClass,
    defineViewState,
    describeValue,
    enumProperty,
    isDestroyed,
    nativeCall,
    nativeCallObject,
    nativeGet,
    nativeOnly,
    nativeSet,
    onActivityRelease,
  } = ctx;
  const { View } = globalThis;

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const where = (method) => "Failed to execute '" + method + "' on 'AutofillManager'";

  // ---- View ----

  // What the view holds, for the autofill service: 'username', 'password', 'emailAddress'... or a
  // service's own names. [] means no hints
  defineViewState(View, 'autofillHints', {
    order: 1010,
    initial: Object.freeze([]),
    convert: (v, what) => {
      // Per Web IDL's sequence: an iterable object; a string does not count
      if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') {
        throw new TypeError(what + ': expected an array of strings, got ' + describeValue(v));
      }
      const hints = Array.from(v, (h) => `${h}`);
      if (hints.includes('')) throw new TypeError(what + ': a hint cannot be an empty string');
      return Object.freeze(hints);
    },
    apply: (standIn, value) => nativeSet(standIn, 'autofillHints', value),
  });

  // Whether the autofill service looks at this view (and its children)
  defineViewState(View, 'importantForAutofill', {
    order: 1011,
    initial: 'auto',
    convert: (v, what) => enumProperty('importantForAutofill', v, what),
    apply: (standIn, value) => nativeSet(standIn, 'importantForAutofill', value),
  });

  // ---- AutofillManager ----

  const managers = new WeakMap();  // Activity -> AutofillManager
  const activityOf = new WeakMap();  // AutofillManager -> Activity
  const last = new WeakMap();  // AutofillManager -> the readings when its activity was destroyed

  function managerOf(activity) {
    let m = managers.get(activity);
    if (m === undefined) {
      m = nativeCallObject(activity, 'autofillManager', []);
      managers.set(activity, m);
      activityOf.set(m, activity);
    }
    return m;
  }

  onActivityRelease((activity) => {
    const m = managerOf(activity);
    last.set(m, Object.freeze({
      isEnabled: nativeGet(m, 'isEnabled'),
      hasEnabledAutofillServices: nativeGet(m, 'hasEnabledAutofillServices'),
      isAutofillSupported: nativeGet(m, 'isAutofillSupported'),
    }));
  });

  function requireAlive(m, method) {
    if (isDestroyed(activityOf.get(m))) {
      throw new ctx.DOMException(where(method) + ': the activity has been destroyed', 'InvalidStateError');
    }
  }

  class AutofillManager {
    constructor() {
      nativeOnly(new.target);
    }

    // Ends the session as done (a successful sign-in): the service may now offer to save what was
    // typed. The page stack is made of views in JS, so the system never sees a page finish
    commit() {
      requireAlive(this, 'commit');
      nativeCall(this, 'commit', []);
    }

    // Ends the session without saving
    cancel() {
      requireAlive(this, 'cancel');
      nativeCall(this, 'cancel', []);
    }

    // Shows the service's suggestions for the view now, as if the user had asked
    requestAutofill(view) {
      if (arguments.length < 1) {
        throw new TypeError(where('requestAutofill') + ': 1 argument required, but only 0 present.');
      }
      if (!(view instanceof View)) {
        throw new TypeError(where('requestAutofill') + ": parameter 1 is not of type 'View'.");
      }
      requireAlive(this, 'requestAutofill');
      if (view.activity !== activityOf.get(this)) {
        throw new ctx.DOMException(where('requestAutofill') + ': the view is not attached to this activity',
                                   'InvalidStateError');
      }
      nativeCall(this, 'requestAutofill', [view]);
    }
  }
  // Read-only: from the system while the activity lives, then what was kept
  for (const name of ['isEnabled', 'hasEnabledAutofillServices', 'isAutofillSupported']) {
    Object.defineProperty(AutofillManager.prototype, name, {
      get() {
        const kept = last.get(this);
        return kept !== undefined ? kept[name] : nativeGet(this, name);
      },
      enumerable: true,
      configurable: true,
    });
  }
  defineNativeClass('AutofillManager', AutofillManager);

  // This activity's autofill session. The same object every time
  Object.defineProperty(Activity.prototype, 'autofillManager', {
    get() { return managerOf(this); },
    enumerable: true,
    configurable: true,
  });
})
