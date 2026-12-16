// UIView
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    DIRECTIONAL_INSETS_FIELDS,
    INSETS_FIELDS,
    POINT_FIELDS,
    RECT_FIELDS,
    SIZE_FIELDS,
    TRANSFORM_FIELDS,
    anchorOf,
    callWithBlock,
    constructNative,
    defineNativeClass,
    disown,
    gestureViewOf,
    has,
    kSubscribe,
    nativeCall,
    nativeCallObject,
    nativeCallObjectArray,
    nativeClassCallValue,
    nativeGet,
    nativeGetObject,
    nativeGetObjectArray,
    nativeGetOwned,
    nativeSet,
    nativeSetOwned,
    ownAll,
    ownOne,
    registerBlock,
    releaseBlock,
    requireNative,
    structArg,
    subscribeNative,
    superviewOf,
    toBoolean,
    toDirectionalInsets,
    toInsets,
    toInteger,
    toNumber,
    toNumberOrName,
    toPoint,
    toRect,
    toSize,
    toTransform,
  } = ctx;

  // These are defined in later parts, so forward to them (the original was one big IIFE relying on
  // function hoisting)
  const colorArg = (...a) => ctx.colorArg(...a);
  const colorString = (...a) => ctx.colorString(...a);

  const UIView = defineNativeClass('UIView', class UIView extends UIResponder {
    constructor() {
      super();
      constructNative(this, new.target, 'UIView', []);
    }

    // ---- Animation ----
    //
    // animations **runs right away**: it has finished before this call returns. UIKit records
    // property values before and after it, and the difference is what gets animated, so this takes
    // a function instead of only offering a Promise like other async APIs. It isn't a "callback":
    // it is never called later.
    //
    // The returned Promise resolves when the animation ends, with finished as its value: true if it
    // ran to the end, false if interrupted (the layer's animation was removed, or another animation
    // of the same property started).
    //
    // ObjC has four animateWithDuration:… methods, merged into this one; giving the two spring
    // parameters uses the usingSpringWithDamping one
    static animateWithDuration(duration, options) {
      const seconds = toNumber(duration, 'duration');
      if (seconds < 0) throw new RangeError('duration must be a non-negative number');
      const o = options === undefined || options === null ? {} : options;
      if (typeof o.animations !== 'function') {
        throw new TypeError('UIView.animateWithDuration: animations must be a function');
      }
      const delay = has(o, 'delay') ? toNumber(o.delay, 'delay') : 0;
      if (has(o, 'options') && !Array.isArray(o.options)) {
        throw new TypeError('options must be an array of option names');
      }
      const names = has(o, 'options') ? o.options.map((name) => String(name)) : [];
      const damped = has(o, 'usingSpringWithDamping');
      const pushed = has(o, 'initialSpringVelocity');
      if (damped !== pushed) {
        throw new TypeError(
          'usingSpringWithDamping and initialSpringVelocity must be given together');
      }
      let settle;
      const finished = new Promise((resolve) => { settle = resolve; });
      // The completion notification: native calls it only once and it unregisters itself afterwards
      const completion = registerBlock((done) => settle(done === true), true);
      try {
        callWithBlock(o.animations, (block) => {
          if (damped) {
            nativeClassCallValue(
              'UIView',
              'animateWithDuration:delay:usingSpringWithDamping:initialSpringVelocity:' +
              'options:animations:completion:',
              [seconds, delay, toNumber(o.usingSpringWithDamping, 'usingSpringWithDamping'),
               toNumber(o.initialSpringVelocity, 'initialSpringVelocity'), names, block,
               completion]);
          } else {
            nativeClassCallValue(
              'UIView', 'animateWithDuration:delay:options:animations:completion:',
              [seconds, delay, names, block, completion]);
          }
        });
      } catch (err) {
        // Native rejected the arguments (the animation never started), or animations threw (the
        // animation has started, but the caller gets an exception instead of a Promise): either way
        // nobody will ever wait on this number
        releaseBlock(completion);
        throw err;
      }
      return finished;
    }

    // Changes to views in this code aren't animated, even when it is called inside animations.
    // Also runs right away
    static performWithoutAnimation(actions) {
      if (typeof actions !== 'function') {
        throw new TypeError('UIView.performWithoutAnimation: actions must be a function');
      }
      callWithBlock(actions, (block) => {
        nativeClassCallValue('UIView', 'performWithoutAnimation:', [block]);
      });
    }

    // A plain view has only one event that native needs to know about: traitchange (the trait
    // collection changed). Other names remain JS-only events and don't cross the bridge. Subclasses
    // (controls, scroll views) have their own set and override this hook, but native recognizes
    // traitchange by name first, so they all handle it too
    [kSubscribe](type, on) {
      if (type === 'traitchange' || type === 'layoutsubviews') subscribeNative(this, type, on);
    }

    // ---- Trait collection ----
    // The environment this view is in: dark or light, the screen scale, the text size. Every read
    // gives the current values
    get traitCollection() { return nativeGetObject(this, 'traitCollection'); }
    // Forces this view (and everything inside it) to light or dark. 'unspecified' follows the
    // enclosing level
    get overrideUserInterfaceStyle() {
      requireNative(this, 'overrideUserInterfaceStyle');
      return nativeGet(this, 'overrideUserInterfaceStyle');
    }
    set overrideUserInterfaceStyle(value) {
      requireNative(this, 'overrideUserInterfaceStyle');
      nativeSet(this, 'overrideUserInterfaceStyle', value);
    }

    // ---- Geometry ----
    get frame() {
      requireNative(this, 'frame');
      return toRect(nativeGet(this, 'frame'));
    }
    set frame(value) {
      requireNative(this, 'frame');
      nativeSet(this, 'frame', structArg(value, RECT_FIELDS, 'frame'));
    }
    get bounds() {
      requireNative(this, 'bounds');
      return toRect(nativeGet(this, 'bounds'));
    }
    set bounds(value) {
      requireNative(this, 'bounds');
      nativeSet(this, 'bounds', structArg(value, RECT_FIELDS, 'bounds'));
    }
    get center() {
      requireNative(this, 'center');
      return toPoint(nativeGet(this, 'center'));
    }
    set center(value) {
      requireNative(this, 'center');
      nativeSet(this, 'center', structArg(value, POINT_FIELDS, 'center'));
    }
    get safeAreaInsets() {
      requireNative(this, 'safeAreaInsets');
      return toInsets(nativeGet(this, 'safeAreaInsets'));
    }
    // Margins. The two properties are two views of the same data: the directional one's leading /
    // trailing follow the text direction, the other's left / right are fixed.
    // The value read back **is not necessarily what was written**: when
    // insetsLayoutMarginsFromSafeArea is true the system adds the safe area
    get layoutMargins() {
      requireNative(this, 'layoutMargins');
      return toInsets(nativeGet(this, 'layoutMargins'));
    }
    set layoutMargins(value) {
      requireNative(this, 'layoutMargins');
      nativeSet(this, 'layoutMargins', structArg(value, INSETS_FIELDS, 'layoutMargins'));
    }
    get directionalLayoutMargins() {
      requireNative(this, 'directionalLayoutMargins');
      return toDirectionalInsets(nativeGet(this, 'directionalLayoutMargins'));
    }
    set directionalLayoutMargins(value) {
      requireNative(this, 'directionalLayoutMargins');
      nativeSet(this, 'directionalLayoutMargins',
                structArg(value, DIRECTIONAL_INSETS_FIELDS, 'directionalLayoutMargins'));
    }
    get insetsLayoutMarginsFromSafeArea() {
      requireNative(this, 'insetsLayoutMarginsFromSafeArea');
      return nativeGet(this, 'insetsLayoutMarginsFromSafeArea');
    }
    set insetsLayoutMarginsFromSafeArea(value) {
      requireNative(this, 'insetsLayoutMarginsFromSafeArea');
      nativeSet(this, 'insetsLayoutMarginsFromSafeArea', toBoolean(value));
    }
    get preservesSuperviewLayoutMargins() {
      requireNative(this, 'preservesSuperviewLayoutMargins');
      return nativeGet(this, 'preservesSuperviewLayoutMargins');
    }
    set preservesSuperviewLayoutMargins(value) {
      requireNative(this, 'preservesSuperviewLayoutMargins');
      nativeSet(this, 'preservesSuperviewLayoutMargins', toBoolean(value));
    }
    sizeThatFits(size) {
      return toSize(nativeCall(this, 'sizeThatFits:',
                               [structArg(size, SIZE_FIELDS, 'sizeThatFits')]));
    }
    sizeToFit() { nativeCall(this, 'sizeToFit', []); }
    convertPoint(point, options) {
      const p = structArg(point, POINT_FIELDS, 'convertPoint');
      const o = options || {};
      if (has(o, 'toView')) return toPoint(nativeCall(this, 'convertPoint:toView:', [p, o.toView]));
      if (has(o, 'fromView')) return toPoint(nativeCall(this, 'convertPoint:fromView:', [p, o.fromView]));
      throw new TypeError('convertPoint needs { toView } or { fromView }');
    }
    convertRect(rect, options) {
      const r = structArg(rect, RECT_FIELDS, 'convertRect');
      const o = options || {};
      if (has(o, 'toView')) return toRect(nativeCall(this, 'convertRect:toView:', [r, o.toView]));
      if (has(o, 'fromView')) return toRect(nativeCall(this, 'convertRect:fromView:', [r, o.fromView]));
      throw new TypeError('convertRect needs { toView } or { fromView }');
    }
    hitTest(point) {
      return nativeCallObject(this, 'hitTest:withEvent:',
                              [structArg(point, POINT_FIELDS, 'hitTest')]);
    }

    // ---- Hierarchy ----
    get superview() {
      requireNative(this, 'superview');
      return nativeGetObject(this, 'superview');
    }
    // Reading also rebuilds this level's list of held objects from the native truth (see "Ownership
    // mirror")
    get subviews() {
      return ownAll(this, 'subviews', nativeGetObjectArray(this, 'subviews'));
    }
    get window() {
      requireNative(this, 'window');
      return nativeGetObject(this, 'window');
    }
    addSubview(view) {
      const from = superviewOf(view);
      nativeCall(this, 'addSubview:', [view]);
      disown(from, 'subviews', view);
      ownOne(this, 'subviews', view);
    }
    insertSubview(view, options) {
      const o = options || {};
      const from = superviewOf(view);
      if (has(o, 'atIndex')) {
        nativeCall(this, 'insertSubview:atIndex:', [view, toInteger(o.atIndex, 'atIndex')]);
      } else if (has(o, 'belowSubview')) {
        nativeCall(this, 'insertSubview:belowSubview:', [view, o.belowSubview]);
      } else if (has(o, 'aboveSubview')) {
        nativeCall(this, 'insertSubview:aboveSubview:', [view, o.aboveSubview]);
      } else {
        throw new TypeError(
          'insertSubview needs one of { atIndex } / { belowSubview } / { aboveSubview }');
      }
      disown(from, 'subviews', view);
      ownOne(this, 'subviews', view);
    }
    removeFromSuperview() {
      const from = superviewOf(this);
      nativeCall(this, 'removeFromSuperview', []);
      disown(from, 'subviews', this);
    }
    // Gesture recognizers. The view holds them strongly, the same kind of edge as subviews.
    // A recognizer can be attached to only one view at a time: attaching it to a new view makes
    // UIKit remove it from the old one, so the old edge is cut here as well
    get gestureRecognizers() {
      return ownAll(this, 'gestureRecognizers',
                    nativeGetObjectArray(this, 'gestureRecognizers'));
    }
    addGestureRecognizer(recognizer) {
      const from = gestureViewOf(recognizer);
      nativeCall(this, 'addGestureRecognizer:', [recognizer]);
      disown(from, 'gestureRecognizers', recognizer);
      ownOne(this, 'gestureRecognizers', recognizer);
    }
    removeGestureRecognizer(recognizer) {
      nativeCall(this, 'removeGestureRecognizer:', [recognizer]);
      disown(this, 'gestureRecognizers', recognizer);
    }
    bringSubviewToFront(view) { nativeCall(this, 'bringSubviewToFront:', [view]); }
    sendSubviewToBack(view) { nativeCall(this, 'sendSubviewToBack:', [view]); }
    isDescendantOfView(view) {
      return nativeCall(this, 'isDescendantOfView:', [view]);
    }
    viewWithTag(tag) { return nativeCallObject(this, 'viewWithTag:', [toInteger(tag, 'tag')]); }
    setNeedsLayout() { nativeCall(this, 'setNeedsLayout', []); }
    layoutIfNeeded() { nativeCall(this, 'layoutIfNeeded', []); }
    setNeedsDisplay() { nativeCall(this, 'setNeedsDisplay', []); }

    // Corner radius, border and shadow all live here. A view and its layer are one-to-one; reading
    // it twice gives the same object
    get layer() { return nativeGetOwned(this, 'layer'); }

    // ---- Auto Layout ----
    //
    // **Turn this off before using constraints**, otherwise the system translates frame into a set
    // of required-priority constraints that fight the ones you write. It defaults to true because
    // older code relies entirely on frame.
    // Affine transform. **When it isn't the identity, frame is meaningless** (UIKit's rule); to
    // change position and size use bounds and center
    get transform() {
      requireNative(this, 'transform');
      return toTransform(nativeGet(this, 'transform'));
    }
    set transform(value) {
      requireNative(this, 'transform');
      nativeSet(this, 'transform', structArg(value, TRANSFORM_FIELDS, 'transform'));
    }
    get translatesAutoresizingMaskIntoConstraints() {
      requireNative(this, 'translatesAutoresizingMaskIntoConstraints');
      return nativeGet(this, 'translatesAutoresizingMaskIntoConstraints');
    }
    set translatesAutoresizingMaskIntoConstraints(value) {
      requireNative(this, 'translatesAutoresizingMaskIntoConstraints');
      nativeSet(this, 'translatesAutoresizingMaskIntoConstraints', toBoolean(value));
    }

    get leadingAnchor() { return anchorOf(this, 'leadingAnchor'); }
    get trailingAnchor() { return anchorOf(this, 'trailingAnchor'); }
    // left / right are physical left and right; leading / trailing follow the writing direction.
    // Use leading / trailing unless you really mean "the left of the screen"
    get leftAnchor() { return anchorOf(this, 'leftAnchor'); }
    get rightAnchor() { return anchorOf(this, 'rightAnchor'); }
    get topAnchor() { return anchorOf(this, 'topAnchor'); }
    get bottomAnchor() { return anchorOf(this, 'bottomAnchor'); }
    get widthAnchor() { return anchorOf(this, 'widthAnchor'); }
    get heightAnchor() { return anchorOf(this, 'heightAnchor'); }
    get centerXAnchor() { return anchorOf(this, 'centerXAnchor'); }
    get centerYAnchor() { return anchorOf(this, 'centerYAnchor'); }
    // Aligns by the text baseline, not the frame. The difference is obvious when two lines with
    // different font sizes sit side by side
    get firstBaselineAnchor() { return anchorOf(this, 'firstBaselineAnchor'); }
    get lastBaselineAnchor() { return anchorOf(this, 'lastBaselineAnchor'); }

    // The area left clear for the notch, the Home indicator and the status bar
    get safeAreaLayoutGuide() { return nativeGetOwned(this, 'safeAreaLayoutGuide'); }
    get layoutMarginsGuide() { return nativeGetOwned(this, 'layoutMarginsGuide'); }
    /**
     * Keyboard avoidance. **With the keyboard hidden it sits on the safe area's bottom edge; with
     * the keyboard shown it sits on the keyboard's top edge**, so constrain the content's bottom
     * edge to its topAnchor and one constraint covers both states:
     *
     *     field.bottomAnchor
     *       .constraintEqualToAnchor(view.keyboardLayoutGuide.topAnchor,
     *                                { constant: -16 }).isActive = true;
     */
    get keyboardLayoutGuide() { return nativeGetOwned(this, 'keyboardLayoutGuide'); }
    /**
     * Makes the first responder in this subtree give up its status; the most common way to dismiss
     * the keyboard.
     * When force is true, it does so whether or not the responder agrees.
     */
    endEditing(force) { return nativeCall(this, 'endEditing:', [!!force]); }
    // A comfortable width for a line of text; for long text it reads better than safeArea
    get readableContentGuide() { return nativeGetOwned(this, 'readableContentGuide'); }

    // The constraints installed on this view. Note this is **not** "the constraints that affect
    // this view": constraints are installed on the nearest common ancestor of their ends, so the
    // ones constraining subviews are on the parent
    get constraints() {
      return ownAll(this, 'constraints', nativeGetObjectArray(this, 'constraints'));
    }
    get layoutGuides() {
      return ownAll(this, 'layoutGuides', nativeGetObjectArray(this, 'layoutGuides'));
    }
    addLayoutGuide(guide) {
      nativeCall(this, 'addLayoutGuide:', [guide]);
      ownOne(this, 'layoutGuides', guide);
    }
    removeLayoutGuide(guide) {
      nativeCall(this, 'removeLayoutGuide:', [guide]);
      disown(this, 'layoutGuides', guide);
    }

    // When the intrinsic size changes you must say so, otherwise the solver keeps using the
    // previous value
    invalidateIntrinsicContentSize() {
      nativeCall(this, 'invalidateIntrinsicContentSize', []);
    }

    // Content hugging / compression resistance. Two directions of the same constraint:
    //   hugging                = how firmly it insists "don't stretch me beyond my intrinsic size"
    //   compression resistance = how firmly it insists "don't squeeze me below my intrinsic size"
    // For a flex-1 effect, lower that view's hugging priority and it takes up the remaining space
    contentHuggingPriorityForAxis(axis) {
      return nativeCall(this, 'contentHuggingPriorityForAxis:', [axis]);
    }
    setContentHuggingPriority(priority, options) {
      const o = options || {};
      if (!(has(o, 'forAxis'))) {
        throw new TypeError('setContentHuggingPriority needs { forAxis }');
      }
      nativeCall(this, 'setContentHuggingPriority:forAxis:',
                 [toNumberOrName(priority, 'priority'), o.forAxis]);
    }
    contentCompressionResistancePriorityForAxis(axis) {
      return nativeCall(this, 'contentCompressionResistancePriorityForAxis:', [axis]);
    }
    setContentCompressionResistancePriority(priority, options) {
      const o = options || {};
      if (!(has(o, 'forAxis'))) {
        throw new TypeError('setContentCompressionResistancePriority needs { forAxis }');
      }
      nativeCall(this, 'setContentCompressionResistancePriority:forAxis:',
                 [toNumberOrName(priority, 'priority'), o.forAxis]);
    }

    // How big it should be according to the constraints. sizeThatFits asks for the view's own
    // opinion; this asks what **the constraints of the whole subtree** solve to
    systemLayoutSizeFittingSize(size, options) {
      const target = structArg(size, SIZE_FIELDS, 'systemLayoutSizeFittingSize');
      const o = options || {};
      if (has(o, 'withHorizontalFittingPriority') || has(o, 'verticalFittingPriority')) {
        return toSize(nativeCall(
          this,
          'systemLayoutSizeFittingSize:withHorizontalFittingPriority:verticalFittingPriority:',
          [target, o.withHorizontalFittingPriority, o.verticalFittingPriority]));
      }
      return toSize(nativeCall(this, 'systemLayoutSizeFittingSize:', [target]));
    }

    // ---- Layout debugging ----
    // In our environment UIKit says **nothing at all** about constraint conflicts (stdout / stderr
    // / os_log all measured empty), and JS developers have no Xcode console to look at, so these
    // three are the only way to check for yourself.
    get hasAmbiguousLayout() {
      requireNative(this, 'hasAmbiguousLayout');
      return nativeGet(this, 'hasAmbiguousLayout');
    }
    // Jumps between several equally valid solutions, so you can see by eye what isn't constrained
    // enough
    exerciseAmbiguityInLayout() {
      nativeCall(this, 'exerciseAmbiguityInLayout', []);
    }
    constraintsAffectingLayoutForAxis(axis) {
      return nativeCallObjectArray(this, 'constraintsAffectingLayoutForAxis:', [axis]);
    }

    // ---- Appearance ----
    // Background color. nil means transparent, null on the JS side.
    get backgroundColor() {
      requireNative(this, 'backgroundColor');
      return colorString(nativeGetOwned(this, 'backgroundColor'));
    }
    set backgroundColor(value) {
      requireNative(this, 'backgroundColor');
      {
      const color = colorArg(value, 'backgroundColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'backgroundColor', color);
    };
    }
    get alpha() { requireNative(this, 'alpha'); return nativeGet(this, 'alpha'); }
    set alpha(value) { requireNative(this, 'alpha'); nativeSet(this, 'alpha', toNumber(value, 'alpha')); }
    get isHidden() { requireNative(this, 'isHidden'); return nativeGet(this, 'isHidden'); }
    set isHidden(value) { requireNative(this, 'isHidden'); nativeSet(this, 'isHidden', toBoolean(value)); }
    get clipsToBounds() {
      requireNative(this, 'clipsToBounds');
      return nativeGet(this, 'clipsToBounds');
    }
    set clipsToBounds(value) {
      requireNative(this, 'clipsToBounds');
      nativeSet(this, 'clipsToBounds', toBoolean(value));
    }
    get isOpaque() { requireNative(this, 'isOpaque'); return nativeGet(this, 'isOpaque'); }
    set isOpaque(value) { requireNative(this, 'isOpaque'); nativeSet(this, 'isOpaque', toBoolean(value)); }
    get isUserInteractionEnabled() {
      requireNative(this, 'isUserInteractionEnabled');
      return nativeGet(this, 'isUserInteractionEnabled');
    }
    set isUserInteractionEnabled(value) {
      requireNative(this, 'isUserInteractionEnabled');
      nativeSet(this, 'isUserInteractionEnabled', toBoolean(value));
    }
    get tag() { requireNative(this, 'tag'); return nativeGet(this, 'tag'); }
    set tag(value) { requireNative(this, 'tag'); nativeSet(this, 'tag', toInteger(value, 'tag')); }
    get contentMode() {
      requireNative(this, 'contentMode');
      return nativeGet(this, 'contentMode');
    }
    set contentMode(value) {
      requireNative(this, 'contentMode');
      nativeSet(this, 'contentMode', value);
    }
    // "How big I naturally am". UILabel computes it from its text; a plain UIView returns (-1, -1),
    // meaning no intrinsic size; that is UIViewNoIntrinsicMetric.
    get intrinsicContentSize() {
      requireNative(this, 'intrinsicContentSize');
      return toSize(nativeGet(this, 'intrinsicContentSize'));
    }
  });

  // Fonts. Not directly constructible; use the class methods.

})
