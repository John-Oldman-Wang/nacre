// Where things pop out from: UIPopoverPresentationController and its empty base class
// UIPresentationController, plus popoverPresentationController on UIViewController.
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    INSETS_FIELDS,
    RECT_FIELDS,
    colorArg,
    colorString,
    defineNativeClass,
    describeValue,
    finalCheck,
    nativeClassNames,
    nativeGet,
    nativeGetObjectArray,
    nativeGetOwned,
    nativeSet,
    nativeSetObjectArray,
    nativeSetOwned,
    ownAll,
    requireNative,
    structArg,
    toBoolean,
    toInsets,
    toRect,
  } = ctx;

  // Both classes are created by the system; no `new`
  function noPublicInit(newTarget, hint) {
    finalCheck(newTarget);   // report subclassing first if that's what it is
    throw new TypeError(
      'Illegal constructor: ' + (nativeClassNames.get(newTarget) || 'this class') +
      ' has no public initializer; ' + hint);
  }

  // Base class of presentation controllers. At this point it exists only so the class hierarchy
  // matches iOS (instanceof works the same); it has no members
  defineNativeClass('UIPresentationController', class UIPresentationController extends NSObject {
    constructor() {
      noPublicInit(new.target, 'the system creates it when a page is presented');
    }
  });

  // Configuration for popover presentation: where it pops out from, which way the arrow points,
  // which outside views stay tappable while it is shown.
  // Action sheets and share sheets have one as soon as they are created; an ordinary page must
  // first set modalPresentationStyle to 'popover'
  defineNativeClass('UIPopoverPresentationController',
                    class UIPopoverPresentationController extends UIPresentationController {
    constructor() {
      noPublicInit(new.target, "read it from a page's popoverPresentationController");
    }

    // ---- Where it pops out from ----
    // The system holds these objects, so they are all ownership edges
    get sourceView() { requireNative(this, 'sourceView'); return nativeGetOwned(this, 'sourceView'); }
    set sourceView(value) { requireNative(this, 'sourceView'); nativeSetOwned(this, 'sourceView', value); }
    // Which area within sourceView, in sourceView's coordinates. null means the whole sourceView,
    // following its size
    get sourceRect() {
      requireNative(this, 'sourceRect');
      return toRect(nativeGet(this, 'sourceRect'));
    }
    set sourceRect(value) {
      requireNative(this, 'sourceRect');
      nativeSet(this, 'sourceRect',
                value === null || value === undefined ? null : structArg(value, RECT_FIELDS, 'sourceRect'));
    }
    // Accepts all four kinds: bar button items, tab bar items, views, layout guides
    get sourceItem() { requireNative(this, 'sourceItem'); return nativeGetOwned(this, 'sourceItem'); }
    set sourceItem(value) { requireNative(this, 'sourceItem'); nativeSetOwned(this, 'sourceItem', value); }

    // ---- Arrow and placement ----
    get permittedArrowDirections() {
      requireNative(this, 'permittedArrowDirections');
      return nativeGet(this, 'permittedArrowDirections');
    }
    set permittedArrowDirections(value) {
      requireNative(this, 'permittedArrowDirections');
      // Whether a name is recognized is native's call; this only checks "is it an array"
      if (value === null || typeof value !== 'object' ||
          typeof value[Symbol.iterator] !== 'function') {
        throw new TypeError('permittedArrowDirections must be an array of direction names, got ' +
                            describeValue(value));
      }
      nativeSet(this, 'permittedArrowDirections', Array.from(value));
    }
    get canOverlapSourceViewRect() {
      requireNative(this, 'canOverlapSourceViewRect');
      return nativeGet(this, 'canOverlapSourceViewRect');
    }
    set canOverlapSourceViewRect(value) {
      requireNative(this, 'canOverlapSourceViewRect');
      nativeSet(this, 'canOverlapSourceViewRect', toBoolean(value));
    }
    // The minimum distance between the popover and the screen edges, in pt
    get popoverLayoutMargins() {
      requireNative(this, 'popoverLayoutMargins');
      return toInsets(nativeGet(this, 'popoverLayoutMargins'));
    }
    set popoverLayoutMargins(value) {
      requireNative(this, 'popoverLayoutMargins');
      nativeSet(this, 'popoverLayoutMargins', structArg(value, INSETS_FIELDS, 'popoverLayoutMargins'));
    }

    // ---- Views still tappable outside while it is shown ----
    // The system holds them, so this is a multi-value ownership edge. null is the same as an empty
    // array: none at all
    get passthroughViews() {
      requireNative(this, 'passthroughViews');
      return ownAll(this, 'passthroughViews', nativeGetObjectArray(this, 'passthroughViews'));
    }
    set passthroughViews(value) {
      requireNative(this, 'passthroughViews');
      let list = [];
      if (value !== null && value !== undefined) {
        if (typeof value !== 'object' || typeof value[Symbol.iterator] !== 'function') {
          throw new TypeError('passthroughViews must be an array of UIView or null, got ' +
                              describeValue(value));
        }
        list = Array.from(value);
      }
      nativeSetObjectArray(this, 'passthroughViews', list);
      ownAll(this, 'passthroughViews', list);
    }

    // ---- Appearance ----
    // The popover's background color. null is the system background
    get backgroundColor() {
      requireNative(this, 'backgroundColor');
      return colorString(nativeGetOwned(this, 'backgroundColor'));
    }
    set backgroundColor(value) {
      requireNative(this, 'backgroundColor');
      const color = colorArg(value, 'backgroundColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'backgroundColor', color);
    }
  });

  // ---- UIViewController: adds popoverPresentationController ----
  // Read-only. When the page's style is popover the system creates it on first read; for other
  // styles it is null.
  // The page holds it, so it is an ownership edge: things attached to its wrapper aren't lost
  Object.defineProperty(UIViewController.prototype, 'popoverPresentationController', {
    configurable: true,
    enumerable: false,
    get() {
      requireNative(this, 'popoverPresentationController');
      return nativeGetOwned(this, 'popoverPresentationController');
    },
  });
})
