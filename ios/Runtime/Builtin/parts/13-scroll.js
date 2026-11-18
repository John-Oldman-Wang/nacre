// Scrolling and one-dimensional arrangement
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    INSETS_FIELDS,
    POINT_FIELDS,
    RECT_FIELDS,
    SIZE_FIELDS,
    constructNative,
    defineNativeClass,
    disown,
    has,
    kSubscribe,
    nativeCall,
    nativeGet,
    nativeGetObjectArray,
    nativeGetOwned,
    nativeSet,
    ownAll,
    ownOne,
    requireNative,
    structArg,
    subscribeNative,
    superviewOf,
    toBoolean,
    toInsets,
    toInteger,
    toNumberOrName,
    toPoint,
    toSize,
  } = ctx;

  defineNativeClass('UIScrollView', class UIScrollView extends UIView {
    constructor() {
      super();
      constructNative(this, new.target, 'UIScrollView', []);
    }

    // All the events are on UIScrollViewDelegate, and the delegate is one object rather than a set
    // of actions, so subscription state is kept on the native side; with no listeners at all the
    // delegate isn't attached and nothing crosses the bridge
    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    // ---- Content and offset ----
    get contentOffset() {
      requireNative(this, 'contentOffset');
      return toPoint(nativeGet(this, 'contentOffset'));
    }
    set contentOffset(value) {
      requireNative(this, 'contentOffset');
      nativeSet(this, 'contentOffset', structArg(value, POINT_FIELDS, 'contentOffset'));
    }
    get contentSize() {
      requireNative(this, 'contentSize');
      return toSize(nativeGet(this, 'contentSize'));
    }
    set contentSize(value) {
      requireNative(this, 'contentSize');
      nativeSet(this, 'contentSize', structArg(value, SIZE_FIELDS, 'contentSize'));
    }
    get contentInset() {
      requireNative(this, 'contentInset');
      return toInsets(nativeGet(this, 'contentInset'));
    }
    set contentInset(value) {
      requireNative(this, 'contentInset');
      nativeSet(this, 'contentInset', structArg(value, INSETS_FIELDS, 'contentInset'));
    }
    // contentInset plus what the system adds itself, such as the safe area. Read-only
    get adjustedContentInset() {
      requireNative(this, 'adjustedContentInset');
      return toInsets(nativeGet(this, 'adjustedContentInset'));
    }
    get contentInsetAdjustmentBehavior() {
      requireNative(this, 'contentInsetAdjustmentBehavior');
      return nativeGet(this, 'contentInsetAdjustmentBehavior');
    }
    set contentInsetAdjustmentBehavior(value) {
      requireNative(this, 'contentInsetAdjustmentBehavior');
      nativeSet(this, 'contentInsetAdjustmentBehavior', value);
    }
    setContentOffset(offset, options) {
      const o = options || {};
      nativeCall(this, 'setContentOffset:animated:',
                 [structArg(offset, POINT_FIELDS, 'setContentOffset'), !!o.animated]);
    }
    scrollRectToVisible(rect, options) {
      const o = options || {};
      nativeCall(this, 'scrollRectToVisible:animated:',
                 [structArg(rect, RECT_FIELDS, 'scrollRectToVisible'), !!o.animated]);
    }

    // ---- Two layout guides: the standard scroll-around-stack setup depends entirely on them ----
    // contentLayoutGuide sets how big the content is, frameLayoutGuide the visible area
    get contentLayoutGuide() { return nativeGetOwned(this, 'contentLayoutGuide'); }
    get frameLayoutGuide() { return nativeGetOwned(this, 'frameLayoutGuide'); }

    // ---- Switches ----
    get isScrollEnabled() {
      requireNative(this, 'isScrollEnabled');
      return nativeGet(this, 'isScrollEnabled');
    }
    set isScrollEnabled(value) {
      requireNative(this, 'isScrollEnabled');
      nativeSet(this, 'isScrollEnabled', toBoolean(value));
    }
    get isDirectionalLockEnabled() {
      requireNative(this, 'isDirectionalLockEnabled');
      return nativeGet(this, 'isDirectionalLockEnabled');
    }
    set isDirectionalLockEnabled(value) {
      requireNative(this, 'isDirectionalLockEnabled');
      nativeSet(this, 'isDirectionalLockEnabled', toBoolean(value));
    }
    get bounces() { requireNative(this, 'bounces'); return nativeGet(this, 'bounces'); }
    set bounces(value) { requireNative(this, 'bounces'); nativeSet(this, 'bounces', toBoolean(value)); }
    get alwaysBounceVertical() {
      requireNative(this, 'alwaysBounceVertical');
      return nativeGet(this, 'alwaysBounceVertical');
    }
    set alwaysBounceVertical(value) {
      requireNative(this, 'alwaysBounceVertical');
      nativeSet(this, 'alwaysBounceVertical', toBoolean(value));
    }
    get alwaysBounceHorizontal() {
      requireNative(this, 'alwaysBounceHorizontal');
      return nativeGet(this, 'alwaysBounceHorizontal');
    }
    set alwaysBounceHorizontal(value) {
      requireNative(this, 'alwaysBounceHorizontal');
      nativeSet(this, 'alwaysBounceHorizontal', toBoolean(value));
    }
    // Paging: stops at multiples of the bounds width. Swipers rely on this
    get isPagingEnabled() {
      requireNative(this, 'isPagingEnabled');
      return nativeGet(this, 'isPagingEnabled');
    }
    set isPagingEnabled(value) {
      requireNative(this, 'isPagingEnabled');
      nativeSet(this, 'isPagingEnabled', toBoolean(value));
    }
    // Tap the status bar to scroll to the top. Only one scroll view at a time can have it on
    get scrollsToTop() {
      requireNative(this, 'scrollsToTop');
      return nativeGet(this, 'scrollsToTop');
    }
    set scrollsToTop(value) {
      requireNative(this, 'scrollsToTop');
      nativeSet(this, 'scrollsToTop', toBoolean(value));
    }
    get delaysContentTouches() {
      requireNative(this, 'delaysContentTouches');
      return nativeGet(this, 'delaysContentTouches');
    }
    set delaysContentTouches(value) {
      requireNative(this, 'delaysContentTouches');
      nativeSet(this, 'delaysContentTouches', toBoolean(value));
    }
    get canCancelContentTouches() {
      requireNative(this, 'canCancelContentTouches');
      return nativeGet(this, 'canCancelContentTouches');
    }
    set canCancelContentTouches(value) {
      requireNative(this, 'canCancelContentTouches');
      nativeSet(this, 'canCancelContentTouches', toBoolean(value));
    }

    // ---- Keyboard ----
    // Whether dragging the scroll view dismisses the keyboard. The scroll view doesn't bring up a
    // keyboard itself; it dismisses the keyboard of whichever text input is being edited inside it
    // (or elsewhere). UITextView and UICollectionView inherit it
    get keyboardDismissMode() {
      requireNative(this, 'keyboardDismissMode');
      return nativeGet(this, 'keyboardDismissMode');
    }
    set keyboardDismissMode(value) {
      requireNative(this, 'keyboardDismissMode');
      nativeSet(this, 'keyboardDismissMode', value);
    }

    // ---- Indicators ----
    get showsVerticalScrollIndicator() {
      requireNative(this, 'showsVerticalScrollIndicator');
      return nativeGet(this, 'showsVerticalScrollIndicator');
    }
    set showsVerticalScrollIndicator(value) {
      requireNative(this, 'showsVerticalScrollIndicator');
      nativeSet(this, 'showsVerticalScrollIndicator', toBoolean(value));
    }
    get showsHorizontalScrollIndicator() {
      requireNative(this, 'showsHorizontalScrollIndicator');
      return nativeGet(this, 'showsHorizontalScrollIndicator');
    }
    set showsHorizontalScrollIndicator(value) {
      requireNative(this, 'showsHorizontalScrollIndicator');
      nativeSet(this, 'showsHorizontalScrollIndicator', toBoolean(value));
    }
    get indicatorStyle() {
      requireNative(this, 'indicatorStyle');
      return nativeGet(this, 'indicatorStyle');
    }
    set indicatorStyle(value) {
      requireNative(this, 'indicatorStyle');
      nativeSet(this, 'indicatorStyle', value);
    }
    get verticalScrollIndicatorInsets() {
      requireNative(this, 'verticalScrollIndicatorInsets');
      return toInsets(nativeGet(this, 'verticalScrollIndicatorInsets'));
    }
    set verticalScrollIndicatorInsets(value) {
      requireNative(this, 'verticalScrollIndicatorInsets');
      nativeSet(this, 'verticalScrollIndicatorInsets',
                structArg(value, INSETS_FIELDS, 'verticalScrollIndicatorInsets'));
    }
    get horizontalScrollIndicatorInsets() {
      requireNative(this, 'horizontalScrollIndicatorInsets');
      return toInsets(nativeGet(this, 'horizontalScrollIndicatorInsets'));
    }
    set horizontalScrollIndicatorInsets(value) {
      requireNative(this, 'horizontalScrollIndicatorInsets');
      nativeSet(this, 'horizontalScrollIndicatorInsets',
                structArg(value, INSETS_FIELDS, 'horizontalScrollIndicatorInsets'));
    }
    get automaticallyAdjustsScrollIndicatorInsets() {
      requireNative(this, 'automaticallyAdjustsScrollIndicatorInsets');
      return nativeGet(this, 'automaticallyAdjustsScrollIndicatorInsets');
    }
    set automaticallyAdjustsScrollIndicatorInsets(value) {
      requireNative(this, 'automaticallyAdjustsScrollIndicatorInsets');
      nativeSet(this, 'automaticallyAdjustsScrollIndicatorInsets', toBoolean(value));
    }
    flashScrollIndicators() { nativeCall(this, 'flashScrollIndicators', []); }

    // ---- Deceleration ----
    // A number, or 'normal' (0.998) / 'fast' (0.99)
    get decelerationRate() {
      requireNative(this, 'decelerationRate');
      return nativeGet(this, 'decelerationRate');
    }
    set decelerationRate(value) {
      requireNative(this, 'decelerationRate');
      nativeSet(this, 'decelerationRate', toNumberOrName(value, 'decelerationRate'));
    }

    // ---- Current state, read-only ----
    get isTracking() { requireNative(this, 'isTracking'); return nativeGet(this, 'isTracking'); }
    get isDragging() { requireNative(this, 'isDragging'); return nativeGet(this, 'isDragging'); }
    get isDecelerating() {
      requireNative(this, 'isDecelerating');
      return nativeGet(this, 'isDecelerating');
    }
    get isScrollAnimating() {
      requireNative(this, 'isScrollAnimating');
      return nativeGet(this, 'isScrollAnimating');
    }
  });

  // One-dimensional arrangement container. It draws nothing itself; its job is to translate "lay
  // out in a row / column" into constraints: three equally wide, equally spaced blocks that would
  // take 6 hand-written constraints take 4 lines of properties here.
  defineNativeClass('UIStackView', class UIStackView extends UIView {
    // new UIStackView() or new UIStackView([a, b, c]). The array is passed to native as one handle
    // per element, the same path as NSLayoutConstraint.activateConstraints.
    constructor(arrangedSubviews) {
      super();
      const views = arrangedSubviews == null ? [] : Array.from(arrangedSubviews);
      // The old superviews must be read before native acts; afterwards they are already attached to
      // the stack
      const from = views.map(superviewOf);
      constructNative(this, new.target, 'UIStackView', views);
      for (let i = 0; i < views.length; i++) {
        disown(from[i], 'subviews', views[i]);
        ownOne(this, 'subviews', views[i]);
      }
    }

    // ---- Arrangement ----
    get axis() { requireNative(this, 'axis'); return nativeGet(this, 'axis'); }
    set axis(value) { requireNative(this, 'axis'); nativeSet(this, 'axis', value); }
    get distribution() {
      requireNative(this, 'distribution');
      return nativeGet(this, 'distribution');
    }
    set distribution(value) {
      requireNative(this, 'distribution');
      nativeSet(this, 'distribution', value);
    }
    // 'leading' and 'top' are the same value (likewise 'trailing' / 'bottom'). Both names can be
    // written, but reads always give leading / trailing: in the header Top = Leading, and the alias
    // side can't be looked up in reverse
    get alignment() {
      requireNative(this, 'alignment');
      return nativeGet(this, 'alignment');
    }
    set alignment(value) {
      requireNative(this, 'alignment');
      nativeSet(this, 'alignment', value);
    }
    // A number, or 'system' for the standard system spacing
    get spacing() { requireNative(this, 'spacing'); return nativeGet(this, 'spacing'); }
    set spacing(value) { requireNative(this, 'spacing'); nativeSet(this, 'spacing', toNumberOrName(value, 'spacing')); }
    get isBaselineRelativeArrangement() {
      requireNative(this, 'isBaselineRelativeArrangement');
      return nativeGet(this, 'isBaselineRelativeArrangement');
    }
    set isBaselineRelativeArrangement(value) {
      requireNative(this, 'isBaselineRelativeArrangement');
      nativeSet(this, 'isBaselineRelativeArrangement', toBoolean(value));
    }
    get isLayoutMarginsRelativeArrangement() {
      requireNative(this, 'isLayoutMarginsRelativeArrangement');
      return nativeGet(this, 'isLayoutMarginsRelativeArrangement');
    }
    set isLayoutMarginsRelativeArrangement(value) {
      requireNative(this, 'isLayoutMarginsRelativeArrangement');
      nativeSet(this, 'isLayoutMarginsRelativeArrangement', toBoolean(value));
    }

    // ---- Subviews in the arrangement ----
    // arrangedSubviews is a subset of subviews, but in arrangement order, not z-order
    get arrangedSubviews() {
      return ownAll(this, 'arrangedSubviews',
                    nativeGetObjectArray(this, 'arrangedSubviews'));
    }
    // Anything in the arrangement is also a subview, so the ownership edge goes the same way as
    // addSubview
    addArrangedSubview(view) {
      const from = superviewOf(view);
      nativeCall(this, 'addArrangedSubview:', [view]);
      disown(from, 'subviews', view);
      ownOne(this, 'subviews', view);
    }
    // Only removes it from the arrangement; the view is still a subview (just no longer laid out),
    // so that ownership edge stays.
    // To really remove it use view.removeFromSuperview(); the stack takes it out of the arrangement
    // itself
    removeArrangedSubview(view) {
      nativeCall(this, 'removeArrangedSubview:', [view]);
    }
    insertArrangedSubview(view, options) {
      const o = options || {};
      if (!(has(o, 'atIndex'))) {
        throw new TypeError('insertArrangedSubview needs { atIndex }');
      }
      const from = superviewOf(view);
      nativeCall(this, 'insertArrangedSubview:atIndex:', [view, toInteger(o.atIndex, 'atIndex')]);
      disown(from, 'subviews', view);
      ownOne(this, 'subviews', view);
    }

    // ---- Adjusting the spacing after one item ----
    // spacing can be a number, 'system' (standard system spacing) or 'default' (undo, back to the
    // spacing property). In ObjC the two sentinels are FLT_MIN / FLT_MAX; they are kept out of JS
    setCustomSpacing(spacing, options) {
      const o = options || {};
      if (!(has(o, 'afterView'))) {
        throw new TypeError('setCustomSpacing needs { afterView }');
      }
      nativeCall(this, 'setCustomSpacing:afterView:',
                 [toNumberOrName(spacing, 'spacing'), o.afterView]);
    }
    customSpacingAfterView(view) {
      return nativeCall(this, 'customSpacingAfterView:', [view]);
    }
  });


})
