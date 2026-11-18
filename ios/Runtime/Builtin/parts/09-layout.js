// Auto Layout, CATransaction, trait collections
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    anchorOf,
    constraintOf,
    constructNative,
    define,
    defineNativeClass,
    has,
    nativeCallObject,
    nativeClassCall,
    nativeClassCallValue,
    nativeGet,
    nativeGetOwned,
    nativeOnly,
    nativeSet,
    own,
    requireNative,
    toBoolean,
    toNumber,
    toNumberOrName,
    toRect,
    toText,
    toTextOrNull,
  } = ctx;

  class CATransaction {
    constructor() {
      throw new TypeError(
        'Illegal constructor: CATransaction is a set of class methods, not an object');
    }
    static begin() { nativeClassCallValue('CATransaction', 'begin', []); }
    static commit() { nativeClassCallValue('CATransaction', 'commit', []); }
    static flush() { nativeClassCallValue('CATransaction', 'flush', []); }
    static disableActions() {
      return nativeClassCallValue('CATransaction', 'disableActions', []);
    }
    static setDisableActions(value) {
      nativeClassCallValue('CATransaction', 'setDisableActions:', [toBoolean(value)]);
    }
    static animationDuration() {
      return nativeClassCallValue('CATransaction', 'animationDuration', []);
    }
    static setAnimationDuration(value) {
      nativeClassCallValue('CATransaction', 'setAnimationDuration:', [toNumber(value, 'duration')]);
    }
    static animationTimingFunction() {
      return nativeClassCall('CATransaction', 'animationTimingFunction', []);
    }
    static setAnimationTimingFunction(value) {
      nativeClassCallValue('CATransaction', 'setAnimationTimingFunction:', [value]);
    }
  }
  define(globalThis, 'CATransaction', CATransaction);

  // ---------- Auto Layout ----------
  //
  // A constraint is one equation:
  //
  //     item1.attr1  <relation>  multiplier × item2.attr2 + constant
  //
  // The solver computes every view's frame from all the constraints. So once you use constraints,
  // **stop writing frame**: both write the same value, whoever writes last wins, and the next
  // layout pass overwrites it anyway.
  //
  // An anchor is "a given edge of a given view" turned into an object. It beats the 7-argument
  // constraintWithItem:… in two ways: it is short, and it is **type-safe**: a horizontal anchor
  // can't be connected to a vertical one. Native throws NSInvalidArgumentException; we check on the
  // bridge first and make it a TypeError.
  //
  // Anchors can't be constructed; they only come from a view or a UILayoutGuide.

  // Rebuilds the full selector from "first part + options". The order is spelled out explicitly
  // instead of iterating options: key order is unreliable, and the order of multiplier and constant
  // decides the argument indices.
  function anchorConstraint(anchor, first, other, options) {
    const o = options || {};
    let selector = first + ':';
    const args = [other];
    if (has(o, 'multiplier')) {
      selector += 'multiplier:';
      args.push(toNumber(o.multiplier, 'multiplier'));
    }
    if (has(o, 'constant')) {
      selector += 'constant:';
      args.push(toNumber(o.constant, 'constant'));
    }
    return constraintOf(nativeCallObject(anchor, selector, args), anchor, other);
  }
  // The { forState: [...] } for per-state setters. Missing means throw, not silently treat as
  // normal: "which state it is set for" is the core meaning of these methods, and guessing wrong
  // gives the wrong UI.
  // Things stored per state (UIButton's title color / image / background image) are neither
  // parent-child edges nor property edges, so they slip through both nets, ownOne and
  // nativeSetOwned. "name:state" is used as the ownership edge key: setting the same state again
  // replaces the old one, leaving no extra reference.
  // Measured what happens without this: after the JS reference is dropped and GC runs,
  // imageForState reads back a brand-new wrapper, and everything attached to it is gone. Chrome
  // doesn't lose them in the same spots (Attr nodes, adoptedStyleSheets, getAnimations all measured
  // to survive), so neither should we.
  function stateKey(what, state) {
    return what + ':' + (Array.isArray(state) ? state.join('|') : state);
  }

  function stateOption(options, what) {
    const o = options || {};
    if (!(has(o, 'forState'))) throw new TypeError(what + ' needs { forState }');
    return o.forState;
  }

  // Standard system spacing. The system decides the amount from context (8pt to start with, but it
  // differs near screen edges and between different controls). This is an iOS-only capability with
  // no Web counterpart.
  // When multiplier is omitted it is 1: the multiplicative identity, so omitting it is unambiguous.
  function systemSpacingConstraint(anchor, first, other, options) {
    const o = options || {};
    const multiplier = has(o, 'multiplier') ? toNumber(o.multiplier, 'multiplier') : 1;
    return constraintOf(
      nativeCallObject(anchor, first + ':multiplier:', [other, multiplier]),
      anchor, other);
  }

  const NSLayoutAnchor = defineNativeClass('NSLayoutAnchor',
      class NSLayoutAnchor extends NSObject {
    constructor() { nativeOnly(new.target); }

    constraintEqualToAnchor(other, options) {
      return anchorConstraint(this, 'constraintEqualToAnchor', other, options);
    }
    constraintGreaterThanOrEqualToAnchor(other, options) {
      return anchorConstraint(this, 'constraintGreaterThanOrEqualToAnchor', other, options);
    }
    constraintLessThanOrEqualToAnchor(other, options) {
      return anchorConstraint(this, 'constraintLessThanOrEqualToAnchor', other, options);
    }
  });

  // Horizontal: leading / trailing / left / right / centerX
  defineNativeClass('NSLayoutXAxisAnchor', class NSLayoutXAxisAnchor extends NSLayoutAnchor {
    constructor() { nativeOnly(new.target); }

    constraintEqualToSystemSpacingAfterAnchor(other, options) {
      return systemSpacingConstraint(
        this, 'constraintEqualToSystemSpacingAfterAnchor', other, options);
    }
    constraintGreaterThanOrEqualToSystemSpacingAfterAnchor(other, options) {
      return systemSpacingConstraint(
        this, 'constraintGreaterThanOrEqualToSystemSpacingAfterAnchor', other, options);
    }
    constraintLessThanOrEqualToSystemSpacingAfterAnchor(other, options) {
      return systemSpacingConstraint(
        this, 'constraintLessThanOrEqualToSystemSpacingAfterAnchor', other, options);
    }
    // The distance between two anchors, itself a constrainable quantity
    anchorWithOffsetToAnchor(other) {
      const dimension = nativeCallObject(this, 'anchorWithOffsetToAnchor:', [other]);
      own(dimension, 'from', this);
      own(dimension, 'to', other);
      return dimension;
    }
  });

  // Vertical: top / bottom / centerY / firstBaseline / lastBaseline
  defineNativeClass('NSLayoutYAxisAnchor', class NSLayoutYAxisAnchor extends NSLayoutAnchor {
    constructor() { nativeOnly(new.target); }

    constraintEqualToSystemSpacingBelowAnchor(other, options) {
      return systemSpacingConstraint(
        this, 'constraintEqualToSystemSpacingBelowAnchor', other, options);
    }
    constraintGreaterThanOrEqualToSystemSpacingBelowAnchor(other, options) {
      return systemSpacingConstraint(
        this, 'constraintGreaterThanOrEqualToSystemSpacingBelowAnchor', other, options);
    }
    constraintLessThanOrEqualToSystemSpacingBelowAnchor(other, options) {
      return systemSpacingConstraint(
        this, 'constraintLessThanOrEqualToSystemSpacingBelowAnchor', other, options);
    }
    anchorWithOffsetToAnchor(other) {
      const dimension = nativeCallObject(this, 'anchorWithOffsetToAnchor:', [other]);
      own(dimension, 'from', this);
      own(dimension, 'to', other);
      return dimension;
    }
  });

  // Size: width / height. Only these can be compared with a constant, and only these can take a
  // multiplier
  defineNativeClass('NSLayoutDimension', class NSLayoutDimension extends NSLayoutAnchor {
    constructor() { nativeOnly(new.target); }

    constraintEqualToConstant(value) {
      return nativeCallObject(this, 'constraintEqualToConstant:', [toNumber(value, 'constant')]);
    }
    constraintGreaterThanOrEqualToConstant(value) {
      return nativeCallObject(this, 'constraintGreaterThanOrEqualToConstant:', [toNumber(value, 'constant')]);
    }
    constraintLessThanOrEqualToConstant(value) {
      return nativeCallObject(this, 'constraintLessThanOrEqualToConstant:', [toNumber(value, 'constant')]);
    }
  });

  defineNativeClass('NSLayoutConstraint', class NSLayoutConstraint extends NSObject {
    constructor() { nativeOnly(new.target); }

    // The only switch. When activated, the constraint is installed on the nearest common ancestor
    // of its two ends, so **without a common ancestor it can't be activated**. Native throws an
    // exception; here it becomes a TypeError.
    get isActive() { requireNative(this, 'isActive'); return nativeGet(this, 'isActive'); }
    set isActive(value) { requireNative(this, 'isActive'); nativeSet(this, 'isActive', toBoolean(value)); }

    // The only writable number in a constraint; this is what an animation changes
    get constant() { requireNative(this, 'constant'); return nativeGet(this, 'constant'); }
    set constant(value) { requireNative(this, 'constant'); nativeSet(this, 'constant', toNumber(value, 'constant')); }

    // **Writes accept a string or a number; reads always return a number.** UILayoutPriority is a
    // float with only seven named values; a value like 749 has no name, and forcing reads into
    // strings would mean inventing one.
    get priority() { requireNative(this, 'priority'); return nativeGet(this, 'priority'); }
    set priority(value) { requireNative(this, 'priority'); nativeSet(this, 'priority', toNumberOrName(value, 'priority')); }

    // For debugging. UIKit prints it when it reports a constraint conflict
    get identifier() { requireNative(this, 'identifier'); return nativeGet(this, 'identifier'); }
    set identifier(value) { requireNative(this, 'identifier'); nativeSet(this, 'identifier', toTextOrNull(value)); }

    // The parts fixed at creation
    get multiplier() { requireNative(this, 'multiplier'); return nativeGet(this, 'multiplier'); }
    get relation() { requireNative(this, 'relation'); return nativeGet(this, 'relation'); }
    get firstAttribute() {
      requireNative(this, 'firstAttribute');
      return nativeGet(this, 'firstAttribute');
    }
    get secondAttribute() {
      requireNative(this, 'secondAttribute');
      return nativeGet(this, 'secondAttribute');
    }
    // firstItem / secondItem aren't exposed: native holds them as assign, so they dangle as soon as
    // the view dies, and the header itself says "Access to these properties is not recommended".
    // To get the views at the ends, go through the anchors.
    get firstAnchor() { return nativeGetOwned(this, 'firstAnchor'); }
    get secondAnchor() { return nativeGetOwned(this, 'secondAnchor'); }

    // Batch activation beats setting isActive = true one by one: no intermediate state is briefly
    // unsatisfiable
    static activateConstraints(constraints) {
      nativeClassCall('NSLayoutConstraint', 'activateConstraints:',
                      Array.from(constraints));
    }
    static deactivateConstraints(constraints) {
      nativeClassCall('NSLayoutConstraint', 'deactivateConstraints:',
                      Array.from(constraints));
    }
  });

  // A rectangle that draws nothing. Used for placeholders, grouping and spacing; it saves a layer
  // compared with inserting a transparent UIView.
  // It has two anchors fewer than UIView: no baselines, since it has no text.
  const UILayoutGuide = defineNativeClass('UILayoutGuide', class UILayoutGuide extends NSObject {
    constructor() {
      super();
      constructNative(this, new.target, 'UILayoutGuide', []);
    }
    get owningView() { return nativeGetOwned(this, 'owningView'); }
    // Where this guide sits after solving, in owningView's coordinate space
    get layoutFrame() {
      requireNative(this, 'layoutFrame');
      return toRect(nativeGet(this, 'layoutFrame'));
    }
    get identifier() { requireNative(this, 'identifier'); return nativeGet(this, 'identifier'); }
    set identifier(value) { requireNative(this, 'identifier'); nativeSet(this, 'identifier', toText(value)); }

    get leadingAnchor() { return anchorOf(this, 'leadingAnchor'); }
    get trailingAnchor() { return anchorOf(this, 'trailingAnchor'); }
    get leftAnchor() { return anchorOf(this, 'leftAnchor'); }
    get rightAnchor() { return anchorOf(this, 'rightAnchor'); }
    get topAnchor() { return anchorOf(this, 'topAnchor'); }
    get bottomAnchor() { return anchorOf(this, 'bottomAnchor'); }
    get widthAnchor() { return anchorOf(this, 'widthAnchor'); }
    get heightAnchor() { return anchorOf(this, 'heightAnchor'); }
    get centerXAnchor() { return anchorOf(this, 'centerXAnchor'); }
    get centerYAnchor() { return anchorOf(this, 'centerYAnchor'); }
  });

  // The guide for keeping clear of the keyboard. The ObjC inheritance chain is
  // UIKeyboardLayoutGuide : UITrackingLayoutGuide : UILayoutGuide, mirrored here.
  // UITrackingLayoutGuide's methods that "activate and deactivate constraints automatically by
  // distance from the edges" aren't implemented yet
  const UITrackingLayoutGuide =
    defineNativeClass('UITrackingLayoutGuide', class UITrackingLayoutGuide
                      extends UILayoutGuide {
      constructor() { nativeOnly(new.target); }
    });

  // **With the keyboard hidden it sits on the safe area's bottom edge; with the keyboard shown it
  // sits on the keyboard's top edge**, so one constraint covers both states, with no keyboard
  // notifications to listen to and no animation curve to compute yourself
  defineNativeClass('UIKeyboardLayoutGuide', class UIKeyboardLayoutGuide
                    extends UITrackingLayoutGuide {
    constructor() { nativeOnly(new.target); }

    /** Also follows the iPad's floating / split keyboard. Defaults to false */
    get followsUndockedKeyboard() { return nativeGet(this, 'followsUndockedKeyboard'); }
    set followsUndockedKeyboard(value) {
      nativeSet(this, 'followsUndockedKeyboard', toBoolean(value));
    }
    /** How far ahead to start when swiping down to dismiss the keyboard. Defaults to 0 */
    get keyboardDismissPadding() { return nativeGet(this, 'keyboardDismissPadding'); }
    set keyboardDismissPadding(value) {
      nativeSet(this, 'keyboardDismissPadding', toNumber(value, 'keyboardDismissPadding'));
    }
  });

  // Trait collection: a set of values describing "what the current environment is like". Read from
  // the traitCollection of a view, page or scene; read-only, and you can't create one. Seven fields
  // are exposed for now
  defineNativeClass('UITraitCollection', class UITraitCollection extends NSObject {
    constructor() { nativeOnly(new.target); }
    get userInterfaceStyle() {
      requireNative(this, 'userInterfaceStyle');
      return nativeGet(this, 'userInterfaceStyle');
    }
    // How many pixels 1 pt is on screen
    get displayScale() { requireNative(this, 'displayScale'); return nativeGet(this, 'displayScale'); }
    get preferredContentSizeCategory() {
      requireNative(this, 'preferredContentSizeCategory');
      return nativeGet(this, 'preferredContentSizeCategory');
    }
    get horizontalSizeClass() {
      requireNative(this, 'horizontalSizeClass');
      return nativeGet(this, 'horizontalSizeClass');
    }
    get verticalSizeClass() {
      requireNative(this, 'verticalSizeClass');
      return nativeGet(this, 'verticalSizeClass');
    }
    get accessibilityContrast() {
      requireNative(this, 'accessibilityContrast');
      return nativeGet(this, 'accessibilityContrast');
    }
    get layoutDirection() {
      requireNative(this, 'layoutDirection');
      return nativeGet(this, 'layoutDirection');
    }
  });


  // What this part provides to the others
  Object.assign(ctx, { stateKey, stateOption });
})
