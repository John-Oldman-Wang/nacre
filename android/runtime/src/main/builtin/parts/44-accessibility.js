// Accessibility: screen reader (TalkBack) state on View, and application.accessibilityManager
// (AccessibilityManager). The native side is AccessibilityDomain.kt.
//
// This is one part of the built-in script: the whole file is one function expression. The runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
// Members are added to the existing View (10-view.js) and Application (21-application.js) without
// changing those two files.
//
// Following the general rules for binding classes:
// - Everything on View here is state (JS is the source of truth; writable while free, set on the
//   native side only once attached). Strings are nullable; null and undefined both become null. A
//   misspelled enum name logs a warning and leaves the value unchanged.
// - Java's labelFor and accessibilityTraversalBefore / After take another view's id; here they take
//   the view itself (writing anything that is not a view throws TypeError). The id is issued the
//   same way as in the layout group (viewIdOf in 31-layout.js), so the same view always keeps the
//   same id. If the target is not in the same activity the screen reader cannot find it: no effect,
//   no error.
// - accessibilityDataSensitive exists only from Android 14; on older systems View does not have
//   this property (like renderEffect).
// - AccessibilityManager is one per process and cannot be constructed with new. isEnabled /
//   isTouchExplorationEnabled ask the system on every read; changes fire enabledchange /
//   touchexplorationenabledchange (no data, dispatched on the next turn).
(function (ctx) {
  'use strict';

  const {
    Application,
    defineNativeClass,
    defineViewState,
    describeValue,
    enumArgument,
    enumProperty,
    kSubscribe,
    nativeCall,
    nativeCallObject,
    nativeClassCallValue,
    nativeGet,
    nativeOnly,
    nativeSet,
    reapplyStates,
    refineViewState,
    subscribeNative,
    toInteger,
    toTextOrNull,
    viewIdOf,
  } = ctx;
  const { View, TextView, RecyclerView } = globalThis;

  // ---- State on View ----
  //
  // Ordered after the other groups. importantForAccessibility comes last.
  //
  // How the names interact with importantForAccessibility (measured on Android 17): with 'auto',
  // the screen reader only stops on views that are clickable, have text and the like; a
  // non-clickable empty view (an icon) is not stopped on even with a name. So when Java sets
  // contentDescription, stateDescription or accessibilityPaneTitle it also changes AUTO to YES, and
  // does not change it back when the name is cleared (the screen reader then stops on an empty view
  // that reads nothing). Here we follow that intent and add the missing half: while JS has 'auto',
  // native gets YES if any of the three is non-empty, and AUTO once all are empty. When the native
  // side sets these, it first restores the previous value (keepImportance in AccessibilityDomain),
  // then this code sets it once more by the rule above. Reading always returns the value JS wrote
  function effectiveImportance(view, value) {
    if (value !== 'auto') return value;
    const named = (s) => typeof s === 'string' && s.length > 0;
    return named(view.contentDescription) || named(view.stateDescription) || named(view.accessibilityPaneTitle)
      ? 'yes' : 'auto';
  }
  function applyName(name) {
    return (standIn, value, page, view) => {
      nativeSet(standIn, name, value);
      reapplyStates(view, page, ['importantForAccessibility'], true);
    };
  }

  // The name the screen reader reads: what it is. Always set it on icon-only buttons
  defineViewState(View, 'contentDescription', {
    order: 900,
    initial: null,
    convert: (v) => toTextOrNull(v),
    apply: applyName('contentDescription'),
  });
  // State text ("On", "item 1 of 3"): the screen reader reads it after the name
  defineViewState(View, 'stateDescription', {
    order: 905,
    initial: null,
    convert: (v) => toTextOrNull(v),
    apply: applyName('stateDescription'),
  });
  // One-line hint shown on long press (or mouse hover). Also read by the screen reader when there
  // is no name
  defineViewState(View, 'tooltipText', {
    order: 910,
    initial: null,
    convert: (v) => toTextOrNull(v),
    apply: (standIn, value) => nativeSet(standIn, 'tooltipText', value),
  });
  // Title of an overlay or panel: the screen reader reads it when it appears, disappears, or the
  // title changes
  defineViewState(View, 'accessibilityPaneTitle', {
    order: 915,
    initial: null,
    convert: (v) => toTextOrNull(v),
    apply: applyName('accessibilityPaneTitle'),
  });
  // Marks it as a heading: screen reader users can jump from heading to heading
  defineViewState(View, 'isAccessibilityHeading', {
    order: 920,
    initial: false,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, 'isAccessibilityHeading', value),
  });
  // The screen reader stops on it as one unit (its subviews are read together)
  defineViewState(View, 'isScreenReaderFocusable', {
    order: 925,
    initial: false,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, 'isScreenReaderFocusable', value),
  });
  // Whether the screen reader reads changes on its own: 'none', 'polite' (after what it is
  // currently reading), 'assertive' (interrupting)
  defineViewState(View, 'accessibilityLiveRegion', {
    order: 930,
    initial: 'none',
    convert: (v, what) => enumProperty('accessibilityLiveRegion', v, what),
    apply: (standIn, value) => nativeSet(standIn, 'accessibilityLiveRegion', value),
  });
  // Hidden from accessibility services other than the screen reader (Android 14 and later)
  if (nativeClassCallValue('@accessibility', 'hasDataSensitive', []) === true) {
    defineViewState(View, 'accessibilityDataSensitive', {
      order: 935,
      initial: 'auto',
      convert: (v, what) => enumProperty('accessibilityDataSensitive', v, what),
      apply: (standIn, value) => nativeSet(standIn, 'accessibilityDataSensitive', value),
    });
  }

  // Points at another view: issues the target an id on write (set on native right away if the
  // target is attached; a free one waits until it is attached), and passes the id when set on
  // native
  function viewReference(name) {
    return (v) => {
      if (v === null || v === undefined) return null;
      if (!(v instanceof View)) throw new TypeError(name + ': expected a View or null, got ' + describeValue(v));
      viewIdOf(v);
      return v;
    };
  }
  function applyReference(name) {
    return (standIn, target) => nativeSet(standIn, name, target === null ? null : viewIdOf(target));
  }
  // Which view (text field) this text is the label of: read when the screen reader stops on the
  // text field
  defineViewState(View, 'labelFor', {
    order: 940,
    initial: null,
    convert: viewReference('labelFor'),
    apply: applyReference('labelFor'),
  });
  // Reading order: the screen reader reads this one before that view
  defineViewState(View, 'accessibilityTraversalBefore', {
    order: 945,
    initial: null,
    convert: viewReference('accessibilityTraversalBefore'),
    apply: applyReference('accessibilityTraversalBefore'),
  });
  // Reading order: the screen reader reads this one after that view
  defineViewState(View, 'accessibilityTraversalAfter', {
    order: 950,
    initial: null,
    convert: viewReference('accessibilityTraversalAfter'),
    apply: applyReference('accessibilityTraversalAfter'),
  });

  // Whether the screen reader skips it: 'auto' (the system decides by clickability and text; a view
  // with a name counts as a stop), 'yes', 'no', 'noHideDescendants' (skips it together with its
  // subviews: set this on the content behind an overlay)
  defineViewState(View, 'importantForAccessibility', {
    order: 990,
    initial: 'auto',
    convert: (v, what) => enumProperty('importantForAccessibility', v, what),
    apply: (standIn, value, page, view) =>
      nativeSet(standIn, 'importantForAccessibility', effectiveImportance(view, value)),
  });
  // TextView (and so EditText) and RecyclerView change AUTO to YES in their constructors
  // (measured): the default follows native
  refineViewState(TextView, 'importantForAccessibility', { initial: 'yes' });
  refineViewState(RecyclerView, 'importantForAccessibility', { initial: 'yes' });

  // ---- AccessibilityManager ----

  class AccessibilityManager extends EventTarget {
    constructor() {
      super();
      nativeOnly(new.target);
    }

    // Some accessibility service is on (screen reader, Switch Access, and also password managers
    // and the like)
    get isEnabled() {
      return nativeGet(this, 'isEnabled');
    }
    // "Explore by touch" is on: true whenever the screen reader (TalkBack) is on
    get isTouchExplorationEnabled() {
      return nativeGet(this, 'isTouchExplorationEnabled');
    }

    // How long a piece of UI that goes away by itself should stay (milliseconds). Longer than
    // originalTimeout when the user adjusted "Time to take action" in the accessibility settings.
    // uiContentFlags is what the UI contains: an array of 'icons', 'text', 'controls'
    getRecommendedTimeoutMillis(originalTimeout, uiContentFlags) {
      if (arguments.length < 2) {
        throw new TypeError('getRecommendedTimeoutMillis: 2 arguments required, but only ' + arguments.length + ' present');
      }
      const ms = toInteger(originalTimeout, 'getRecommendedTimeoutMillis: originalTimeout');
      if (ms < 0 || ms > 2147483647) {
        throw new RangeError('getRecommendedTimeoutMillis: originalTimeout must be between 0 and 2147483647, got ' + ms);
      }
      if (uiContentFlags === null || typeof uiContentFlags !== 'object' ||
          typeof uiContentFlags[Symbol.iterator] !== 'function') {
        throw new TypeError('getRecommendedTimeoutMillis: uiContentFlags must be an array of content names, got ' +
                            describeValue(uiContentFlags));
      }
      const names = Array.from(uiContentFlags, (n) => enumArgument('accessibilityContent', n, 'getRecommendedTimeoutMillis'));
      return nativeCall(this, 'getRecommendedTimeoutMillis', [ms, names]);
    }

    // Interrupts what the screen reader is reading. Does nothing when no accessibility service is
    // on
    interrupt() {
      nativeCall(this, 'interrupt', []);
    }

    [kSubscribe](type, on) {
      if (type === 'enabledchange' || type === 'touchexplorationenabledchange') subscribeNative(this, type, on);
    }
  }
  defineNativeClass('AccessibilityManager', AccessibilityManager);

  // One per process, requested from native on first read
  let manager = null;
  Object.defineProperty(Application.prototype, 'accessibilityManager', {
    get() {
      if (manager === null) manager = nativeCallObject(this, 'accessibilityManager', []);
      return manager;
    },
    enumerable: true,
    configurable: true,
  });
})
