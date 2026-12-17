// iOS native symbols. For the rules, see the notes in types/ios.d.ts.
//
// Views. UIView and a few of its subclasses. The Auto Layout part is in layout.d.ts.

// ---------------------------------------------------------------------------
// Views
// ---------------------------------------------------------------------------

/**
 * The event object for each event name on a view. `addEventListener` types the callback's argument
 * by it.
 */
interface UIViewEventMap {
  /** The trait collection changed. */
  'traitchange': UITraitChangeEvent;
  /**
   * The view laid out its subviews and its `bounds.size` or `safeAreaInsets` changed since the
   * previous notification. Dispatched synchronously.
   */
  'layoutsubviews': Event;
}

declare class UIView extends UIResponder {
  constructor();

  /**
   * Change a view's properties with animation.
   *
   * `animations` **runs synchronously**: it has finished before this call returns. Change view
   * properties inside it (`alpha`, `frame`, `transform`, `backgroundColor`, or change constraints
   * and then call `layoutIfNeeded()`), and those changes take effect with animation.
   *
   * @param duration how long the animation lasts, in **seconds**. 0 means no animation; the
   * changes take effect immediately.
   * @returns fulfills when the animation ends. `true` means it ran to completion, `false` means it
   * was interrupted (another animation of the same property started, or the animation on the
   * layer was removed).
   * @throws {TypeError} `animations` is not a function, the duration is not a non-negative number,
   * or an option name is not recognized. An exception thrown inside `animations` is rethrown to
   * the caller as-is.
   *
   * @example
   * await UIView.animateWithDuration(0.3, { animations() { card.alpha = 0; } });
   * card.removeFromSuperview();
   */
  static animateWithDuration(
    duration: number,
    options: {
      /** Runs synchronously. Change view properties inside it. */
      animations: () => void;
      /** How long to wait before starting, in **seconds**. Defaults to 0. */
      delay?: number;
      /** The curve and other options. Defaults to `['curveEaseInOut']`. */
      options?: readonly UIViewAnimationOptions[];
      /**
       * The spring's damping, 0 to 1: 1 does not bounce, smaller bounces more. Giving it makes
       * this a spring animation, and it must be given together with `initialSpringVelocity`.
       */
      usingSpringWithDamping?: number;
      /**
       * The spring's initial velocity, in "multiples of the full distance per second". Usually 0.
       */
      initialSpringVelocity?: number;
    },
  ): Promise<boolean>;
  /**
   * Run code whose changes to views are not animated, even if it is called inside `animations`.
   * Runs synchronously.
   *
   * @throws {TypeError} `actions` is not a function. An exception thrown inside `actions` is
   * rethrown to the caller as-is.
   */
  static performWithoutAnimation(actions: () => void): void;

  /**
   * The environment this view is in: dark or light, the screen scale, the text size.
   * When it changes, a `traitchange` event is dispatched, with a `UITraitChangeEvent` as the event
   * object.
   */
  readonly traitCollection: UITraitCollection;
  /**
   * Force this view (and everything inside it) to use light or dark, regardless of the system
   * setting. Defaults to `'unspecified'`: follow the enclosing view.
   */
  overrideUserInterfaceStyle: UIUserInterfaceStyle;

  // Geometry. Each read of frame creates a new CGRect with read-only fields; a plain object also
  // works when writing
  get frame(): CGRect;
  set frame(value: CGRectLike);
  get bounds(): CGRect;
  set bounds(value: CGRectLike);
  get center(): CGPoint;
  set center(value: CGPointLike);
  readonly safeAreaInsets: UIEdgeInsets;
  /**
   * Layout margins, in points. `layoutMarginsGuide` and a `UIStackView` with
   * `isLayoutMarginsRelativeArrangement` on are inset by them.
   *
   * `leading` / `trailing` follow the text direction. The value read back is not necessarily
   * the one written: when `insetsLayoutMarginsFromSafeArea` is `true`, the system adds the safe
   * area.
   */
  get directionalLayoutMargins(): NSDirectionalEdgeInsets;
  set directionalLayoutMargins(value: NSDirectionalEdgeInsetsLike);
  /**
   * The same margins, with left and right fixed. It is the same data as
   * `directionalLayoutMargins`; writing either one changes the other.
   */
  get layoutMargins(): UIEdgeInsets;
  set layoutMargins(value: UIEdgeInsetsLike);
  /**
   * Defaults to `true`: on the edges where the view extends beyond the safe area, the safe area is
   * added to the margins automatically. Set it to `false` for "exactly what I wrote".
   */
  insetsLayoutMarginsFromSafeArea: boolean;
  /**
   * Defaults to `false`. `true`: when the superview's margins are larger than its own, the
   * superview's are used.
   */
  preservesSuperviewLayoutMargins: boolean;
  /**
   * "How big I naturally am". A plain UIView returns (-1, -1), meaning it has no intrinsic size;
   * UILabel computes it from its text.
   */
  readonly intrinsicContentSize: CGSize;

  // Hierarchy
  readonly superview: UIView | null;
  readonly subviews: readonly UIView[];
  readonly window: UIWindow | null;

  // Appearance
  get backgroundColor(): string | null;
  set backgroundColor(value: ColorValue | null);
  /**
   * Write 0.6 and you read back 0.6000000238418579: it is backed by CALayer.opacity, a 32-bit
   * float.
   */
  alpha: number;
  isHidden: boolean;
  clipsToBounds: boolean;
  isOpaque: boolean;
  isUserInteractionEnabled: boolean;
  tag: number;
  contentMode: UIViewContentMode;

  /** Reads layout synchronously. JS runs on the main thread, so this naturally holds. */
  sizeThatFits(size: CGSizeLike): CGSize;
  sizeToFit(): void;
  convertPoint(point: CGPointLike, options: { toView: UIView | null }): CGPoint;
  convertPoint(point: CGPointLike, options: { fromView: UIView | null }): CGPoint;
  convertRect(rect: CGRectLike, options: { toView: UIView | null }): CGRect;
  convertRect(rect: CGRectLike, options: { fromView: UIView | null }): CGRect;
  /**
   * Recursively finds the target view at this point. Returns null if nothing is hit, which is a
   * valid answer.
   */
  hitTest(point: CGPointLike): UIView | null;

  addSubview(view: UIView): void;
  insertSubview(view: UIView, options: { atIndex: number }): void;
  insertSubview(view: UIView, options: { belowSubview: UIView }): void;
  insertSubview(view: UIView, options: { aboveSubview: UIView }): void;
  removeFromSuperview(): void;
  bringSubviewToFront(view: UIView): void;
  sendSubviewToBack(view: UIView): void;
  isDescendantOfView(view: UIView): boolean;
  viewWithTag(tag: number): UIView | null;

  // Gesture recognizers. The view holds them; a recognizer can be attached to only one view at a
  // time
  /**
   * Each read is a new array, holding the same objects. The system's own recognizers are included.
   */
  readonly gestureRecognizers: readonly UIGestureRecognizer[];
  /** If the recognizer was attached to another view, it is first removed from that view. */
  addGestureRecognizer(recognizer: UIGestureRecognizer): void;
  removeGestureRecognizer(recognizer: UIGestureRecognizer): void;

  setNeedsLayout(): void;
  layoutIfNeeded(): void;
  setNeedsDisplay(): void;

  /**
   * Rounded corners, borders and shadows are all on this. A view and its layer are one-to-one;
   * reading it twice gives the same object.
   */
  readonly layer: CALayer;

  // ---- Auto Layout ----

  /**
   * Set it to false before using constraints; otherwise the system translates frame into a set of
   * constraints at required priority, which fight directly with the ones you write. Defaults to
   * true.
   */
  /**
   * Affine transform.
   *
   * **When it is not the identity, `frame` is meaningless** (a UIKit rule): to change position and
   * size, use `bounds` and `center`.
   */
  transform: CGAffineTransform;
  translatesAutoresizingMaskIntoConstraints: boolean;

  readonly leadingAnchor: NSLayoutXAxisAnchor;
  readonly trailingAnchor: NSLayoutXAxisAnchor;
  readonly leftAnchor: NSLayoutXAxisAnchor;
  readonly rightAnchor: NSLayoutXAxisAnchor;
  readonly topAnchor: NSLayoutYAxisAnchor;
  readonly bottomAnchor: NSLayoutYAxisAnchor;
  readonly widthAnchor: NSLayoutDimension;
  readonly heightAnchor: NSLayoutDimension;
  readonly centerXAnchor: NSLayoutXAxisAnchor;
  readonly centerYAnchor: NSLayoutYAxisAnchor;
  readonly firstBaselineAnchor: NSLayoutYAxisAnchor;
  readonly lastBaselineAnchor: NSLayoutYAxisAnchor;

  /** The area left clear for the notch, the Home indicator and the status bar. */
  readonly safeAreaLayoutGuide: UILayoutGuide;
  readonly layoutMarginsGuide: UILayoutGuide;
  /**
   * Keyboard avoidance. **When the keyboard is hidden it sits at the bottom edge of the safe area;
   * when it is shown it sits at the keyboard's top edge**, so constrain the bottom of your content
   * to its `topAnchor`: one constraint covers both states, in sync with the keyboard animation.
   *
   * Note: UIKit only drives `keyboardLayoutGuide` on `UIViewController.view` and its subviews;
   * reading `keyboardLayoutGuide.layoutFrame` on a `UIWindow` directly always yields zero.
   */
  readonly keyboardLayoutGuide: UIKeyboardLayoutGuide;
  /**
   * Make the first responder in this subtree give up its status: the most common way to dismiss
   * the keyboard. When `force` is `true`, it does so whether the responder agrees or not.
   */
  endEditing(force?: boolean): boolean;
  /** A comfortable line width for reading; long text reads better with it than with safeArea. */
  readonly readableContentGuide: UILayoutGuide;

  /** The constraints installed on this view, not "the constraints that affect this view". */
  readonly constraints: readonly NSLayoutConstraint[];
  readonly layoutGuides: readonly UILayoutGuide[];
  addLayoutGuide(guide: UILayoutGuide): void;
  removeLayoutGuide(guide: UILayoutGuide): void;

  invalidateIntrinsicContentSize(): void;

  /**
   * How strongly it insists "do not stretch me beyond my intrinsic size". Lower it and this one
   * takes up the remaining space.
   */
  contentHuggingPriorityForAxis(axis: UILayoutConstraintAxis): number;
  setContentHuggingPriority(
    priority: UILayoutPriorityLike,
    options: { forAxis: UILayoutConstraintAxis },
  ): void;
  /** How strongly it insists "do not squeeze me below my intrinsic size". */
  contentCompressionResistancePriorityForAxis(axis: UILayoutConstraintAxis): number;
  setContentCompressionResistancePriority(
    priority: UILayoutPriorityLike,
    options: { forAxis: UILayoutConstraintAxis },
  ): void;

  /**
   * The size solved from the constraints of the whole subtree. sizeThatFits asks for the view's own
   * opinion.
   */
  systemLayoutSizeFittingSize(size: CGSizeLike): CGSize;
  systemLayoutSizeFittingSize(
    size: CGSizeLike,
    options: {
      withHorizontalFittingPriority: UILayoutPriorityLike;
      verticalFittingPriority: UILayoutPriorityLike;
    },
  ): CGSize;

  /**
   * The constraints are insufficient and there are several valid solutions. UIKit does not report
   * this on its own; you have to ask.
   */
  readonly hasAmbiguousLayout: boolean;
  /**
   * Jump between several equally valid solutions, so you can see by eye where the constraints are
   * insufficient.
   */
  exerciseAmbiguityInLayout(): void;
  constraintsAffectingLayoutForAxis(
    axis: UILayoutConstraintAxis,
  ): readonly NSLayoutConstraint[];

  addEventListener<K extends keyof UIViewEventMap>(
    type: K,
    callback: ((event: UIViewEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are custom events: `dispatchEvent` is public API, so JS can dispatch its own
   * events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof UIViewEventMap>(
    type: K,
    callback: ((event: UIViewEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

/** The event object for each event name on a scroll view. */
interface UIScrollViewEventMap extends UIViewEventMap {
  'scroll': Event;
  'dragbegin': Event;
  /** The system asks synchronously where to stop: the listener changes `targetContentOffset`. */
  'beforedragend': UIScrollViewDragEndEvent;
  'dragend': Event;
  'deceleratebegin': Event;
  'decelerateend': Event;
  'scrollanimationend': Event;
  'scrolltotop': Event;
  'adjustedcontentinsetchange': Event;
}

/**
 * Whether to dismiss the keyboard when the user drags the scroll view.
 *
 * - `'none'`: do not dismiss (the default)
 * - `'onDrag'`: dismiss as soon as dragging starts
 * - `'interactive'`: the keyboard follows the finger down, and whether it is dismissed is decided
 *   on release
 * - `'onDragWithAccessory'` / `'interactiveWithAccessory'`: as above, including the accessory bar
 *   above the keyboard
 */
type UIScrollViewKeyboardDismissMode =
  | 'none' | 'onDrag' | 'interactive' | 'onDragWithAccessory' | 'interactiveWithAccessory';

/**
 * A scrollable view.
 *
 * ```js
 * const scroller = new UIScrollView();
 * const column = new UIStackView();
 * column.axis = 'vertical';
 * scroller.addSubview(column);
 * NSLayoutConstraint.activateConstraints([
 *   // Pin all four edges to contentLayoutGuide: it determines how big the content is
 *   column.topAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.topAnchor),
 *   column.bottomAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.bottomAnchor),
 *   column.leadingAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.leadingAnchor),
 *   column.trailingAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.trailingAnchor),
 *   // Pin the width to frameLayoutGuide: no horizontal scrolling
 *   column.widthAnchor.constraintEqualToAnchor(scroller.frameLayoutGuide.widthAnchor),
 * ]);
 * ```
 *
 * Scrolling is driven by UIKit on the **main thread**; JS only receives notifications. The
 * `scroll` event is not cancelable, and several scrolls within one turn are **coalesced into
 * one**, so do not count events; for the position, read `contentOffset`.
 */
declare class UIScrollView extends UIView {
  constructor();

  /**
   * The scroll position: the offset of the content's top-left corner from the visible area's
   * top-left corner, positive when scrolled down.
   */
  contentOffset: CGPoint;
  /**
   * How big the content is. If you pin `contentLayoutGuide` with constraints, you need not set it
   * yourself.
   */
  contentSize: CGSize;
  /** Extra scrollable space around the content. */
  contentInset: UIEdgeInsets;
  /** `contentInset` plus what the system adds on its own (the safe area). */
  readonly adjustedContentInset: UIEdgeInsets;
  /** Whether the system includes the safe area in `contentInset`. Defaults to `'automatic'`. */
  contentInsetAdjustmentBehavior: UIScrollViewContentInsetAdjustmentBehavior;

  /**
   * Scroll to a position with animation. `scrollanimationend` is dispatched when the animation
   * ends.
   */
  setContentOffset(offset: CGPoint, options?: { animated?: boolean }): void;
  /** Scroll until this rectangle is just visible. Does nothing if it is already fully visible. */
  scrollRectToVisible(rect: CGRect, options?: { animated?: boolean }): void;
  /** Flash the scroll indicators to hint "this can scroll". */
  flashScrollIndicators(): void;

  /** The extent of the content. Pin all four edges to it and the content decides its own size. */
  readonly contentLayoutGuide: UILayoutGuide;
  /** The visible extent. Pinning the width to it means "no horizontal scrolling". */
  readonly frameLayoutGuide: UILayoutGuide;

  /** Defaults to `true`. Use it to turn off dragging temporarily. */
  isScrollEnabled: boolean;
  /** Lock to one direction while dragging. Defaults to `false`. */
  isDirectionalLockEnabled: boolean;
  /** Bounce at the edges. Defaults to `true`. */
  bounces: boolean;
  /**
   * Allow vertical dragging even when the content is smaller than the visible area. Defaults to
   * `false`; `bounces` must be on too.
   */
  alwaysBounceVertical: boolean;
  /** The horizontal version. Defaults to `false`. */
  alwaysBounceHorizontal: boolean;
  /** Paging: stop at whole multiples of the `bounds` width/height. Defaults to `false`. */
  isPagingEnabled: boolean;
  /** Tap the status bar to scroll to the top. Defaults to `true`; only one can be on at a time. */
  scrollsToTop: boolean;
  /**
   * Delay handing touches to the content, to see first whether it is a drag. Defaults to `true`.
   */
  delaysContentTouches: boolean;
  /**
   * Whether it can still turn into a drag after the content has been pressed. Defaults to `true`.
   */
  canCancelContentTouches: boolean;

  /** Defaults to `true`. */
  showsVerticalScrollIndicator: boolean;
  /** Defaults to `true`. */
  showsHorizontalScrollIndicator: boolean;
  /** Scroll indicator style. Defaults to `'default'`. */
  indicatorStyle: UIScrollViewIndicatorStyle;
  verticalScrollIndicatorInsets: UIEdgeInsets;
  horizontalScrollIndicatorInsets: UIEdgeInsets;
  /**
   * Let the system compute the indicators' insets from the safe area automatically. Defaults to
   * `true`.
   */
  automaticallyAdjustsScrollIndicatorInsets: boolean;

  /** How fast it decelerates after release. Defaults to `'normal'`. */
  decelerationRate: UIScrollViewDecelerationRate;

  /**
   * Whether to dismiss the keyboard when the user drags it. Defaults to `'none'`. Subclasses
   * (`UITextView`, `UICollectionView`) have it too. Writing an unrecognized value: a warning, and
   * the value is unchanged.
   */
  keyboardDismissMode: UIScrollViewKeyboardDismissMode;

  /** A finger is down on it (not necessarily dragging yet). */
  readonly isTracking: boolean;
  /** Being dragged. */
  readonly isDragging: boolean;
  /** Gliding with momentum after release. */
  readonly isDecelerating: boolean;
  /** Running the `setContentOffset` animation. */
  readonly isScrollAnimating: boolean;

  addEventListener<K extends keyof UIScrollViewEventMap>(
    type: K,
    callback: ((event: UIScrollViewEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are custom events: `dispatchEvent` is public API, so JS can dispatch its own
   * events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof UIScrollViewEventMap>(
    type: K,
    callback: ((event: UIScrollViewEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

/**
 * The configuration of "this page" on the navigation bar. Cannot be constructed: every
 * `UIViewController` comes with one.
 *
 * ```js
 * page.navigationItem.title = 'Settings';
 * page.navigationItem.rightBarButtonItems = [new UIBarButtonItem({ title: 'Done' })];
 * ```
 */
declare class UINavigationItem extends NSObject {
  private constructor();
  /** The text in the middle of the navigation bar. The same thing as `UIViewController.title`. */
  title: string | null;
  /** Subtitle (iOS 26 and later). */
  subtitle: string | null;
  /** The text on the back button of the next page. If not set, this page's `title` is used. */
  backButtonTitle: string | null;
  /** Hide the back button. **Once hidden, swipe-to-go-back stops working too.** */
  hidesBackButton: boolean;
  /** Use a custom view as the title. When it is set, `title` is ignored. */
  titleView: UIView | null;
  /**
   * Left buttons. **Once set, swipe-to-go-back stops working**: the system no longer dares assume
   * back semantics.
   */
  leftBarButtonItems: readonly UIBarButtonItem[];
  /** Right buttons. */
  rightBarButtonItems: readonly UIBarButtonItem[];
}

/** The event object for each event name on a navigation controller. */
interface UINavigationControllerEventMap extends UIViewControllerEventMap {
  /** Which page is about to be shown. */
  'beforeshow': UINavigationControllerEvent;
  /** Which page has been shown. */
  'show': UINavigationControllerEvent;
}

/**
 * A page stack. Push pages on and pop them off; the back button and the edge swipe-back gesture
 * come from the system.
 *
 * ```js
 * const home = new UIViewController();
 * home.title = 'Home';
 * const nav = new UINavigationController(home);
 * win.rootViewController = nav;
 *
 * const detail = new UIViewController();
 * detail.title = 'Details';
 * nav.pushViewController(detail, { animated: true });
 * ```
 *
 * You need not keep references yourself: the stack holds the pages in it, and the window holds
 * the stack.
 */
declare class UINavigationController extends UIViewController {
  /**
   * Without an argument the stack is empty; passing one is the same as
   * `initWithRootViewController:`.
   */
  constructor(rootViewController?: UIViewController);

  /**
   * The current page stack, bottom first. It reads as a snapshot; change it by assignment or with
   * `setViewControllers`.
   */
  viewControllers: readonly UIViewController[];
  /** The one on top of the stack. */
  readonly topViewController: UIViewController | null;
  /** The modal page if there is one; otherwise the same as `topViewController`. */
  readonly visibleViewController: UIViewController | null;

  /** Push. A page already on the stack is not pushed again. */
  pushViewController(viewController: UIViewController, options?: { animated?: boolean }): void;
  /**
   * Pop, returning the page that was popped; returns `null` when only the bottom page is left and
   * it cannot be popped.
   */
  popViewController(options?: { animated?: boolean }): UIViewController | null;
  /** Pop until this page is on top, returning the ones popped. */
  popToViewController(
    viewController: UIViewController,
    options?: { animated?: boolean },
  ): readonly UIViewController[];
  /** Pop until only the bottom page is left. */
  popToRootViewController(options?: { animated?: boolean }): readonly UIViewController[];
  /**
   * Replace the whole stack. With `animated`, the system plays a push or a pop depending on whether
   * the new top is in the old stack.
   */
  setViewControllers(
    viewControllers: readonly UIViewController[],
    options?: { animated?: boolean },
  ): void;

  /** Whether the navigation bar is hidden. Defaults to `false`. */
  isNavigationBarHidden: boolean;
  /** Hide/show the navigation bar with animation. */
  setNavigationBarHidden(hidden: boolean, options?: { animated?: boolean }): void;

  addEventListener<K extends keyof UINavigationControllerEventMap>(
    type: K,
    callback: ((event: UINavigationControllerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are custom events: `dispatchEvent` is public API, so JS can dispatch its own
   * events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof UINavigationControllerEventMap>(
    type: K,
    callback: ((event: UINavigationControllerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

/**
 * Events that can be listened to on a window. They correspond to changes of isKeyWindow and
 * isHidden.
 */
type UIWindowEventType = 'becomekey' | 'resignkey' | 'becomevisible' | 'becomehidden';

/** The event object for each event name on a window. */
interface UIWindowEventMap extends UIViewEventMap {
  'becomekey': Event;
  'resignkey': Event;
  'becomevisible': Event;
  'becomehidden': Event;
}

/**
 * The root of the view tree; it must be bound to a scene.
 *
 *   new UIWindow(scene)   all arguments given, the native object is created right away
 *   new UIWindow()        the JS object exists first; the native object is created when
 *                         windowScene is assigned
 *
 * The latter decouples construction from binding without inventing a new API: windowScene is
 * already a writable ObjC property, and a window without a scene is a valid state in ObjC too.
 *
 * You need not keep a reference yourself: from the moment it is bound to a scene, the scene holds
 * this window (UIWindowScene.windows is the native-side ownership, and the runtime mirrors it on
 * the JS side).
 */
declare class UIWindow extends UIView {
  constructor(scene?: UIWindowScene);
  windowScene: UIWindowScene | null;
  rootViewController: UIViewController | null;
  windowLevel: number;
  readonly isKeyWindow: boolean;
  readonly canBecomeKeyWindow: boolean;
  makeKeyAndVisible(): void;
  makeKeyWindow(): void;

  /**
   * Listeners must be registered before makeKeyAndVisible(); otherwise the event has already been
   * dispatched.
   */
  addEventListener<K extends keyof UIWindowEventMap>(
    type: K,
    callback: ((event: UIWindowEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are custom events: `dispatchEvent` is public API, so JS can dispatch its own
   * events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof UIWindowEventMap>(
    type: K,
    callback: ((event: UIWindowEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

/**
 * The event object for each event name on a page. The four appearance and disappearance events
 * are merged in from appearance.d.ts.
 */
interface UIViewControllerEventMap {
  /** The trait collection changed. */
  'traitchange': UITraitChangeEvent;
  /**
   * The page's view is about to lay out its subviews (`viewWillLayoutSubviews`) and its
   * `bounds.size` or `safeAreaInsets` changed since the previous notification. Dispatched
   * synchronously.
   */
  'beforelayout': Event;
  /**
   * The page's view finished laying out its subviews (`viewDidLayoutSubviews`) and its
   * `bounds.size` or `safeAreaInsets` changed since the previous notification. Dispatched
   * synchronously.
   */
  'layout': Event;
  /** When presented modally: the user started dragging it down. */
  'beforedismiss': Event;
  /** When presented modally: the user dragged it away. */
  'dismiss': Event;
  /** When presented modally: `isModalInPresentation` blocked an attempt to drag it away. */
  'dismissattempt': Event;
}

/** A page. Constructible: we create it, the system does not hand it to us. */
declare class UIViewController extends UIResponder {
  constructor();
  readonly view: UIView;
  /** The title on the navigation bar. The next page's back button shows this by default. */
  title: string | null;
  /**
   * This page's configuration on the navigation bar. Lazily created by the view controller itself;
   * never `null`.
   */
  readonly navigationItem: UINavigationItem;

  /**
   * Present a page modally. `completion` is a block, so here it is a Promise that fulfills once
   * the presentation animation finishes.
   */
  presentViewController(
    viewController: UIViewController,
    options?: { animated?: boolean },
  ): Promise<boolean>;
  /** Dismiss the modal page this one presented. */
  dismissViewController(options?: { animated?: boolean }): Promise<boolean>;
  /** The modal page it presented. */
  readonly presentedViewController: UIViewController | null;
  /** The one that presented it. */
  readonly presentingViewController: UIViewController | null;
  /** How it is presented. Defaults to `'automatic'` (which becomes `'pageSheet'` on iPhone). */
  modalPresentationStyle: UIModalPresentationStyle;
  /** The transition animation. Defaults to `'coverVertical'`. */
  modalTransitionStyle: UIModalTransitionStyle;
  /**
   * Once open, the user **cannot drag it away** and can only leave through the exits you provide.
   * Defaults to `false`.
   *
   * This is the "state declared in advance" version of the synchronous callback
   * `presentationControllerShouldDismiss:`, so that callback does not need the ability to call
   * back into JS synchronously.
   */
  isModalInPresentation: boolean;

  addEventListener<K extends keyof UIViewControllerEventMap>(
    type: K,
    callback: ((event: UIViewControllerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are custom events: `dispatchEvent` is public API, so JS can dispatch its own
   * events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof UIViewControllerEventMap>(
    type: K,
    callback: ((event: UIViewControllerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
  /** The navigation controller it is in; `null` if it is not on a stack. */
  readonly navigationController: UINavigationController | null;
  /** The parent container controller (a navigation controller is one kind of container). */
  readonly parentViewController: UIViewController | null;

  /**
   * This page's item on the tab bar: title, image, badge.
   *
   * If not set, the system creates one from the page's `title`. Writing `null` does not clear it;
   * it makes the system create a new one.
   */
  get tabBarItem(): UITabBarItem;
  set tabBarItem(value: UITabBarItem | null);
  /** The tab bar controller this page is in. `null` when it is not in any tab bar controller. */
  readonly tabBarController: UITabBarController | null;

  /**
   * The environment this page is in: dark or light, the screen scale, the text size.
   * When it changes, a `traitchange` event is dispatched, with a `UITraitChangeEvent` as the event
   * object.
   */
  readonly traitCollection: UITraitCollection;
  /**
   * Force this page (and everything inside it) to use light or dark, regardless of the system
   * setting. Defaults to `'unspecified'`: follow the enclosing one.
   */
  overrideUserInterfaceStyle: UIUserInterfaceStyle;

  /**
   * Child controllers, in the order they were added. Used when writing your own container (for
   * example, drawing your own tab bar). Pages managed by navigation and tab bar controllers are in
   * here too.
   */
  readonly childViewControllers: readonly UIViewController[];
  /**
   * Take a page in as a child controller. **It only sets up the parent-child relationship and
   * does not touch the views**; the full three lines are:
   *
   * ```js
   * parent.addChildViewController(child);
   * parent.view.addSubview(child.view);
   * child.didMoveToParentViewController(parent);
   * ```
   *
   * If `child` already has a parent controller, it is removed from there first.
   */
  addChildViewController(childController: UIViewController): void;
  /**
   * Leave the parent controller. Call `willMoveToParentViewController(null)` and remove the view
   * first.
   */
  removeFromParentViewController(): void;
  /**
   * Notify "about to change parent controller". `null` means about to leave.
   * `addChildViewController` calls it for you; when removing, call it yourself.
   */
  willMoveToParentViewController(parent: UIViewController | null): void;
  /**
   * Notify "the parent controller has changed". Call it yourself after adding;
   * `removeFromParentViewController` makes the `null` call for you.
   */
  didMoveToParentViewController(parent: UIViewController | null): void;
  /**
   * Margins to leave clear beyond the system's safe area, in pt. Defaults to 0 on all four edges.
   */
  additionalSafeAreaInsets: UIEdgeInsets;
}

/**
 * An item on the tab bar. Attached to a page's `tabBarItem`.
 *
 * ```js
 * page.tabBarItem = new UITabBarItem({
 *   title: 'Home',
 *   image: UIImage.systemImageNamed('house'),
 * });
 * page.tabBarItem.badgeValue = '3';
 * ```
 *
 * `title`, `image`, `isEnabled` and `tag` are inherited from `UIBarItem`.
 */
declare class UITabBarItem extends UIBarItem {
  constructor(options?: {
    title?: string | null;
    image?: UIImage | null;
    selectedImage?: UIImage | null;
    tag?: number;
    badgeValue?: string | null;
    badgeColor?: string | UIColor | null;
  });
  /** The image swapped in when selected. `null` means `image` is still used when selected. */
  selectedImage: UIImage | null;
  /** The badge text in the top-right corner. `null` means no badge. */
  badgeValue: string | null;
  /** The badge's background color. Reads as a string; `null` is the system's default red. */
  get badgeColor(): string | null;
  set badgeColor(value: string | UIColor | null);
}

/**
 * The tab bar itself. Get it from `tabBarController.tabBar`; you cannot create one yourself.
 *
 * Only two colors are exposed. Which items it has is determined by the tab bar controller's
 * `viewControllers`.
 */
declare class UITabBar extends UIView {
  private constructor();
  /** The color of the selected item. `null` follows the system. */
  get tintColor(): string | null;
  set tintColor(value: string | UIColor | null);
  /** The color of the unselected items. `null` is the system default. */
  get unselectedItemTintColor(): string | null;
  set unselectedItemTintColor(value: string | UIColor | null);
}

/**
 * The navigation controller's `beforeshow` and `show`: the page about to be shown, or already
 * shown.
 */
declare class UINavigationControllerEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UINavigationControllerEvent, 'viewController'>>);
  readonly viewController: UIViewController;
}

/** The `tabselect` event. */
declare class UITabBarControllerEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UITabBarControllerEvent, 'viewController'>>);
  /** The page the user tapped. */
  readonly viewController: UIViewController;
}

/** The event object for each event name on a tab bar controller. */
interface UITabBarControllerEventMap extends UIViewControllerEventMap {
  /** The user tapped an item. */
  'tabselect': UITabBarControllerEvent;
}

/**
 * The bottom tab bar. Each page takes one item; tapping an item shows its page.
 *
 * ```js
 * const tabs = new UITabBarController();
 * tabs.viewControllers = [home, market, profile];
 * win.rootViewController = tabs;
 * ```
 *
 * What each item looks like is determined by **the page's own** `tabBarItem`.
 * You need not keep references yourself: it holds each of its pages.
 */
declare class UITabBarController extends UIViewController {
  constructor();

  /**
   * The pages, in left-to-right order on the tab bar. It reads as a snapshot; change it by
   * assignment or with `setViewControllers`.
   */
  get viewControllers(): readonly UIViewController[];
  set viewControllers(value: readonly UIViewController[] | null);
  /** Same as above, optionally animated. */
  setViewControllers(
    viewControllers: readonly UIViewController[],
    options?: { animated?: boolean },
  ): void;

  /**
   * The index of the selected page, counting from 0. -1 when there are no pages, or the system's
   * "More" is selected.
   */
  selectedIndex: number;
  /** The selected page. What you write must be one of `viewControllers`. */
  get selectedViewController(): UIViewController | null;
  set selectedViewController(value: UIViewController);

  /** The tab bar. Used to change its colors. */
  readonly tabBar: UITabBar;
  /** Whether the tab bar is hidden. */
  isTabBarHidden: boolean;
  /** Hide or show it, optionally animated. */
  setTabBarHidden(hidden: boolean, options?: { animated?: boolean }): void;
  /**
   * Whether the tab bar shrinks into a small bar when the content scrolls. Defaults to
   * `'automatic'`.
   */
  tabBarMinimizeBehavior: UITabBarMinimizeBehavior;

  /**
   * `tabselect`: the user tapped an item. The event object has `viewController`. When presented
   * modally, `beforedismiss` / `dismiss` / `dismissattempt` can also be listened to.
   */
  addEventListener<K extends keyof UITabBarControllerEventMap>(
    type: K,
    callback: ((event: UITabBarControllerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are custom events: `dispatchEvent` is public API, so JS can dispatch its own
   * events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof UITabBarControllerEventMap>(
    type: K,
    callback: ((event: UITabBarControllerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

declare class UILabel extends UIView {
  constructor();
  text: string | null;
  // null_resettable in ObjC: writing null restores the system default; reads are never null
  get font(): UIFont;
  set font(value: UIFont | null);
  get textColor(): string;
  set textColor(value: ColorValue | null);
  textAlignment: NSTextAlignment;
  lineBreakMode: NSLineBreakMode;
  /** 0 means no limit on the number of lines. */
  numberOfLines: number;
  adjustsFontSizeToFitWidth: boolean;
  minimumScaleFactor: number;
  baselineAdjustment: UIBaselineAdjustment;
  isHighlighted: boolean;
  get highlightedTextColor(): string | null;
  set highlightedTextColor(value: ColorValue | null);
  isEnabled: boolean;
  get shadowColor(): string | null;
  set shadowColor(value: ColorValue | null);
  get shadowOffset(): CGSize;
  set shadowOffset(value: CGSizeLike);
  /**
   * Multi-line text needs to know its width before computing its intrinsic height; this provides
   * it.
   */
  preferredMaxLayoutWidth: number;
}

// ---------------------------------------------------------------------------
// Displaying images
// ---------------------------------------------------------------------------

/**
 * "What to do when the image is bigger / smaller than the container, or has a different aspect
 * ratio" is handled by `UIView`'s `contentMode`, not by this class.
 *
 * When setting `contentMode` to `'scaleAspectFill'`, remember to also set `clipsToBounds = true`;
 * otherwise the overflow is drawn outside the container: `contentMode` only decides how the
 * content is placed, not clipping.
 */
declare class UIImageView extends UIView {
  constructor();
  /**
   * The image to display. When given an animated image (a multi-frame GIF / APNG / WebP), it starts
   * playing by itself, with each frame's duration and the loop count as written in the file;
   * switching to a still image or `null` stops it.
   *
   * Playback is driven by an animation named `'nacreImageFrames'` on this view's layer, which can
   * be read with `layer.animationForKey('nacreImageFrames')`.
   */
  image: UIImage | null;
  /** Shown when `isHighlighted` is true; used for the pressed state. */
  highlightedImage: UIImage | null;
  isHighlighted: boolean;
  /** Template images (`renderingMode` is `'alwaysTemplate'`) are tinted with this color. */
  get tintColor(): string;
  set tintColor(value: ColorValue | null);
  /**
   * Whether UIKit's own frame-by-frame animation (`animationImages`, not exposed yet) is playing.
   * **Playback of animated image files is not reflected here**: after assigning an animated image
   * to `image`, it is still `false`.
   */
  readonly isAnimating: boolean;
}

/**
 * Options for `UIView.animateWithDuration()`. Pick one of the curves (`curveEaseInOut` if none is
 * given); the rest can be combined.
 *
 * | Value | Meaning |
 * | --- | --- |
 * | `curveEaseInOut` / `curveEaseIn` / `curveEaseOut` / `curveLinear` | The speed curve |
 * | `allowUserInteraction` | The view still responds to touches during the animation (off by default) |
 * | `beginFromCurrentState` | Start from what is on screen now, not where the previous animation ends |
 * | `repeat` | Repeat forever. The returned Promise never fulfills |
 * | `autoreverse` | Play back and forth; use with `repeat` |
 * | `layoutSubviews` | Lay out subviews along with the animation |
 * | `allowAnimatedContent` | Redraw the content on every frame of the animation |
 * | `overrideInheritedDuration` | When nested inside another animation, do not follow its duration |
 * | `overrideInheritedCurve` | When nested inside another animation, do not follow its curve |
 * | `overrideInheritedOptions` | When nested inside another animation, do not follow its options |
 */
type UIViewAnimationOptions =
  | 'layoutSubviews'
  | 'allowUserInteraction'
  | 'beginFromCurrentState'
  | 'repeat'
  | 'autoreverse'
  | 'overrideInheritedDuration'
  | 'overrideInheritedCurve'
  | 'allowAnimatedContent'
  | 'overrideInheritedOptions'
  | 'curveEaseInOut'
  | 'curveEaseIn'
  | 'curveEaseOut'
  | 'curveLinear';
