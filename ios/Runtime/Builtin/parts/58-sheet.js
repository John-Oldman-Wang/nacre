// Sheet presentation: UISheetPresentationController, UISheetPresentationControllerDetent,
// UISheetPresentationControllerDetentResolutionContext, and sheetPresentationController on
// UIViewController.
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    callWithBlock,
    defineNativeClass,
    describeValue,
    has,
    internalEventHandlers,
    kSubscribe,
    nativeCall,
    nativeCallVoid,
    nativeClassCall,
    nativeGet,
    nativeGetObject,
    nativeGetObjectArray,
    nativeGetOwned,
    nativeNameOf,
    nativeSet,
    nativeSetObjectArray,
    nativeSetOwned,
    ownAll,
    requireNative,
    subscribeNative,
    toBoolean,
    toText,
  } = ctx;

  function noPublicInit(newTarget, hint) {
    throw new TypeError(
      'Illegal constructor: ' + nativeNameOf(newTarget) +
      ' has no public initializer; ' + hint);
  }

  // detent -> resolver callback
  const resolvers = new WeakMap();

  internalEventHandlers.set('@resolve', (detent) => {
    const resolver = resolvers.get(detent);
    if (typeof resolver !== 'function') return;
    const context = nativeGetObject(detent, '@currentContext');
    const answer = resolver(context);
    if (answer !== null && answer !== undefined) {
      if (typeof answer !== 'number') {
        throw new TypeError('customDetent resolver must return a number or null');
      }
      if (!Number.isFinite(answer) || answer <= 0) {
        throw new RangeError('customDetent resolver must return a positive number or null');
      }
    }
    nativeCall(detent, 'nacre:provideDetentHeight:', [answer ?? null]);
  });

  defineNativeClass('UISheetPresentationControllerDetentResolutionContext',
                    class UISheetPresentationControllerDetentResolutionContext extends NSObject {
    constructor() {
      noPublicInit(new.target, 'it is passed to a custom detent resolver');
    }
    get containerTraitCollection() {
      requireNative(this, 'containerTraitCollection');
      return nativeGetObject(this, 'containerTraitCollection');
    }
    get maximumDetentValue() {
      requireNative(this, 'maximumDetentValue');
      return nativeGet(this, 'maximumDetentValue');
    }
  });

  defineNativeClass('UISheetPresentationControllerDetent',
                    class UISheetPresentationControllerDetent extends NSObject {
    constructor() {
      noPublicInit(new.target, 'use mediumDetent(), largeDetent(), or customDetent()');
    }

    static mediumDetent() {
      return nativeClassCall('UISheetPresentationControllerDetent', 'mediumDetent', []);
    }
    static largeDetent() {
      return nativeClassCall('UISheetPresentationControllerDetent', 'largeDetent', []);
    }
    static customDetent(options) {
      if (options === null || typeof options !== 'object') {
        throw new TypeError('customDetent needs an options object');
      }
      let identifier = null;
      if (has(options, 'identifier') && options.identifier !== null &&
          options.identifier !== undefined) {
        identifier = toText(options.identifier);
      }
      if (has(options, 'resolver') && options.resolver !== undefined) {
        if (typeof options.resolver !== 'function') {
          throw new TypeError('customDetent: resolver must be a function');
        }
        const detent = nativeClassCall('UISheetPresentationControllerDetent',
                                       'customDetentWithIdentifier:resolver', [identifier]);
        resolvers.set(detent, options.resolver);
        return detent;
      }
      if (!has(options, 'height') || options.height === undefined) {
        throw new TypeError('customDetent needs either height or resolver');
      }
      if (typeof options.height !== 'number') {
        throw new TypeError('customDetent: height must be a number');
      }
      if (!Number.isFinite(options.height) || options.height <= 0) {
        throw new RangeError('customDetent: height must be a positive number');
      }
      return nativeClassCall('UISheetPresentationControllerDetent',
                             'customDetentWithIdentifier:height:', [identifier, options.height]);
    }

    get identifier() { requireNative(this, 'identifier'); return nativeGet(this, 'identifier'); }
    get backgroundEffect() {
      requireNative(this, 'backgroundEffect');
      return nativeGetOwned(this, 'backgroundEffect');
    }
    set backgroundEffect(value) {
      requireNative(this, 'backgroundEffect');
      nativeSetOwned(this, 'backgroundEffect', value);
    }

    resolvedValueInContext(context) {
      return nativeCall(this, 'resolvedValueInContext:', [context]);
    }
  });

  defineNativeClass('UISheetPresentationController',
                    class UISheetPresentationController extends UIPresentationController {
    constructor() {
      noPublicInit(new.target, "read it from a page's sheetPresentationController");
    }

    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    get sourceView() { requireNative(this, 'sourceView'); return nativeGetOwned(this, 'sourceView'); }
    set sourceView(value) { requireNative(this, 'sourceView'); nativeSetOwned(this, 'sourceView', value); }

    get prefersPageSizing() {
      requireNative(this, 'prefersPageSizing');
      return nativeGet(this, 'prefersPageSizing');
    }
    set prefersPageSizing(value) {
      requireNative(this, 'prefersPageSizing');
      nativeSet(this, 'prefersPageSizing', toBoolean(value));
    }

    get prefersEdgeAttachedInCompactHeight() {
      requireNative(this, 'prefersEdgeAttachedInCompactHeight');
      return nativeGet(this, 'prefersEdgeAttachedInCompactHeight');
    }
    set prefersEdgeAttachedInCompactHeight(value) {
      requireNative(this, 'prefersEdgeAttachedInCompactHeight');
      nativeSet(this, 'prefersEdgeAttachedInCompactHeight', toBoolean(value));
    }

    get widthFollowsPreferredContentSizeWhenEdgeAttached() {
      requireNative(this, 'widthFollowsPreferredContentSizeWhenEdgeAttached');
      return nativeGet(this, 'widthFollowsPreferredContentSizeWhenEdgeAttached');
    }
    set widthFollowsPreferredContentSizeWhenEdgeAttached(value) {
      requireNative(this, 'widthFollowsPreferredContentSizeWhenEdgeAttached');
      nativeSet(this, 'widthFollowsPreferredContentSizeWhenEdgeAttached', toBoolean(value));
    }

    get prefersGrabberVisible() {
      requireNative(this, 'prefersGrabberVisible');
      return nativeGet(this, 'prefersGrabberVisible');
    }
    set prefersGrabberVisible(value) {
      requireNative(this, 'prefersGrabberVisible');
      nativeSet(this, 'prefersGrabberVisible', toBoolean(value));
    }

    get preferredCornerRadius() {
      requireNative(this, 'preferredCornerRadius');
      return nativeGet(this, 'preferredCornerRadius');
    }
    set preferredCornerRadius(value) {
      requireNative(this, 'preferredCornerRadius');
      if (value !== null && value !== undefined) {
        if (typeof value !== 'number') {
          throw new TypeError('preferredCornerRadius must be a number or null');
        }
        if (!Number.isFinite(value) || value < 0) {
          throw new RangeError('preferredCornerRadius must be a non-negative number or null');
        }
      }
      nativeSet(this, 'preferredCornerRadius', value ?? null);
    }

    get detents() {
      requireNative(this, 'detents');
      return ownAll(this, 'detents', nativeGetObjectArray(this, 'detents'));
    }
    set detents(value) {
      requireNative(this, 'detents');
      if (value === null || typeof value !== 'object' ||
          typeof value[Symbol.iterator] !== 'function') {
        throw new TypeError('detents must be an array of UISheetPresentationControllerDetent, got ' +
                            describeValue(value));
      }
      const list = Array.from(value);
      if (list.length === 0) {
        throw new RangeError('detents cannot be empty');
      }
      nativeSetObjectArray(this, 'detents', list);
      ownAll(this, 'detents', list);
    }

    get selectedDetentIdentifier() {
      requireNative(this, 'selectedDetentIdentifier');
      return nativeGet(this, 'selectedDetentIdentifier');
    }
    set selectedDetentIdentifier(value) {
      requireNative(this, 'selectedDetentIdentifier');
      nativeSet(this, 'selectedDetentIdentifier',
                value === null || value === undefined ? null : toText(value));
    }

    get largestUndimmedDetentIdentifier() {
      requireNative(this, 'largestUndimmedDetentIdentifier');
      return nativeGet(this, 'largestUndimmedDetentIdentifier');
    }
    set largestUndimmedDetentIdentifier(value) {
      requireNative(this, 'largestUndimmedDetentIdentifier');
      nativeSet(this, 'largestUndimmedDetentIdentifier',
                value === null || value === undefined ? null : toText(value));
    }

    get prefersScrollingExpandsWhenScrolledToEdge() {
      requireNative(this, 'prefersScrollingExpandsWhenScrolledToEdge');
      return nativeGet(this, 'prefersScrollingExpandsWhenScrolledToEdge');
    }
    set prefersScrollingExpandsWhenScrolledToEdge(value) {
      requireNative(this, 'prefersScrollingExpandsWhenScrolledToEdge');
      nativeSet(this, 'prefersScrollingExpandsWhenScrolledToEdge', toBoolean(value));
    }

    invalidateDetents() {
      nativeCallVoid(this, 'invalidateDetents');
    }
    animateChanges(changes) {
      if (typeof changes !== 'function') {
        throw new TypeError('animateChanges: changes must be a function');
      }
      callWithBlock(changes, (block) => {
        nativeCall(this, 'animateChanges:', [block]);
      });
    }
  });

  Object.defineProperty(UIViewController.prototype, 'sheetPresentationController', {
    configurable: true,
    enumerable: false,
    get() {
      requireNative(this, 'sheetPresentationController');
      return nativeGetOwned(this, 'sheetPresentationController');
    },
  });
})
