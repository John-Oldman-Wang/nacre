// Scenes, pages, navigation, windows, tabs
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    Event,
    INSETS_FIELDS,
    WebSocketClass,
    answerInvoke,
    colorArg,
    colorString,
    constructNative,
    defineNativeClass,
    disown,
    dispatchEventOn,
    has,
    initWrapper,
    kHandle,
    kSubscribe,
    nativeCall,
    nativeCallAsync,
    nativeCallObject,
    nativeCallObjectArray,
    nativeCallVoid,
    nativeClassCall,
    nativeClasses,
    nativeGet,
    nativeGetObject,
    nativeGetObjectArray,
    nativeGetOwned,
    nativeOnly,
    nativeSet,
    nativeSetObject,
    nativeSetObjectArray,
    nativeSetOwned,
    own,
    ownAll,
    ownOne,
    parentControllerOf,
    preloadPaths,
    requireNative,
    sessionCookies,
    structArg,
    subscribeNative,
    toBoolean,
    toInsets,
    toInteger,
    toNumber,
    toPoint,
    toRect,
    toText,
    toTextOrNull,
    native,
    nearestNative,
  } = ctx;

  // Rebuilds the ownership edges after the navigation stack changes; see UINavigationController
  const kSyncStack = Symbol('syncStack');

  defineNativeClass('UISceneSession', class UISceneSession extends NSObject {
    constructor() { nativeOnly(new.target); }
    // 'UIWindowSceneSessionRoleApplication' and so on; decides what UI this scene should draw
    get role() { return nativeGet(this, 'role'); }
    get persistentIdentifier() { return nativeGet(this, 'persistentIdentifier'); }
    get userInfo() { return nativeGet(this, 'userInfo'); }
    // Checked before writing: handing the value to the archiver unchecked would silently drop
    // functions, turn Dates into strings and silently clear values that aren't objects.
    // null clears it; anything else must be a plain object whose values pass the single check used
    // for arbitrary data handed to native (a property list, so no null)
    set userInfo(value) {
      if (value !== null && value !== undefined) {
        if (typeof value !== 'object' || Array.isArray(value)) {
          throw new TypeError('userInfo must be a plain object or null, got ' +
                              (Array.isArray(value) ? 'an array' : typeof value));
        }
        ctx.checkPlainData(value, 'userInfo', { verb: 'stored' });
      }
      nativeSet(this, 'userInfo', value === undefined ? null : value);
    }
  });

  // A scene the system creates and connects. Not constructible: the SDK itself marks init
  // NS_UNAVAILABLE, with a comment saying it is "called by UIKit, not intended to be called by
  // apps".
  defineNativeClass('UIWindowScene', class UIWindowScene extends UIScene {
    constructor() { nativeOnly(new.target); }

    // The trait collection of the whole scene: read here whether the system setting is dark or
    // light
    get traitCollection() { return nativeGetObject(this, 'traitCollection'); }
    // Native always fires the scene lifecycle events, no subscription needed; only traitchange has
    // to be reported to native
    [kSubscribe](type, on) {
      if (type === 'traitchange') subscribeNative(this, type, on);
    }

    // This scene's own foreground/background state; not the same as application.state (the
    // aggregate over all scenes)
    get activationState() { return nativeGet(this, 'activationState'); }
    get session() { return nativeGetOwned(this, 'session'); }
    // The ObjC property is named fullScreen with the getter isFullScreen; the latter is used here
    get isFullScreen() { return nativeGet(this, 'isFullScreen'); }

    // The title shown on the card in the multitasking switcher
    get title() { return nativeGet(this, 'title'); }
    set title(value) { nativeSet(this, 'title', toTextOrNull(value)); }
    get subtitle() { return nativeGet(this, 'subtitle'); }
    set subtitle(value) { nativeSet(this, 'subtitle', toText(value)); }

    // Scene-level URL opening. application.openURL is app-level; both exist
    openURL(url, options) { return nativeCallAsync(this, 'openURL', [String(url)]); }
  });

  // Pages. Constructible: we create them, the system doesn't hand them out.
  // Presented page -> the page presenting it. Native's presentingViewController is a weak back
  // edge, and here it is only used to find "whose ownership edge to release", hence a WeakMap
  const presenterOf = new WeakMap();
  // Rebuilds the "whom it is presenting" edge from the native truth: keep it while still
  // presenting, release it otherwise
  function syncPresented(vc) {
    if (vc != null) nativeGetOwned(vc, 'presentedViewController');
  }

  defineNativeClass('UIViewController', class UIViewController extends UIResponder {
    constructor() {
      super();
      constructNative(this, new.target, 'UIViewController', []);
    }
    get view() { return nativeGetOwned(this, 'view'); }
    // The title on the navigation bar. The back button uses the previous page's title by default,
    // so this one property is enough to make "back" work
    get title() { requireNative(this, 'title'); return nativeGet(this, 'title'); }
    set title(value) { requireNative(this, 'title'); nativeSet(this, 'title', toTextOrNull(value)); }
    // Both are weak back edges on the ObjC side, so the JS side makes them strong
    // Modal events (beforedismiss / dismiss / dismissattempt).
    // Note that UINavigationController overrides this hook, so a modally presented navigation
    // controller doesn't receive these: its side only handles navigation events
    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    // ---- Modal presentation ----
    // completion is a block, so this returns a Promise; async is always a Promise
    presentViewController(viewController, options) {
      // Arguments are checked first. Without the check, passing null throws V8's own "Invalid value
      // used as weak map key" after this page's previous ownership edges have already been
      // replaced; passing a view makes native present nothing and resolve false, while JS keeps a
      // wrong ownership edge. Per the rules native objects aren't converted: anything that isn't a
      // page throws TypeError
      if (!(viewController instanceof UIViewController)) {
        const got = viewController === null ? 'null'
          : typeof viewController !== 'object' ? typeof viewController
          : (viewController.constructor && viewController.constructor.name) || 'object';
        throw new TypeError('presentViewController: viewController must be a UIViewController; got ' + got);
      }
      const o = options || {};
      const done = nativeCallAsync(this, 'presentViewController',
                                   [viewController, !!o.animated]);
      // Native's presentedViewController is a strong reference, so the JS side needs a matching
      // edge too.
      // presentViewController: sets up this relationship synchronously, so it is recorded right
      // here
      own(this, 'presentedViewController', viewController);
      // When this edge is released isn't decided by JS alone: the user can swipe the page away. A
      // permanent subscription to an internal event releases it when that happens, regardless of
      // whether anyone listens to dismiss
      presenterOf.set(viewController, this);
      native.subscribe(viewController[kHandle], '@dismissed', true);
      return done;
    }
    // Can be called on the presenter, or on the presented page itself (UIKit forwards it to the
    // presenter). So after dismissal both ends are synced from the native truth.
    // Released only after the animation ends: native still holds the page during the animation
    dismissViewController(options) {
      const o = options || {};
      const done = nativeCallAsync(this, 'dismissViewController', [!!o.animated]);
      const settle = () => {
        syncPresented(this);
        syncPresented(presenterOf.get(this));
      };
      done.then(settle, settle);
      return done;
    }
    get presentedViewController() {
      return nativeGetOwned(this, 'presentedViewController');
    }
    // Weak back edge, made strong on the JS side
    get presentingViewController() {
      return nativeGetOwned(this, 'presentingViewController');
    }
    get modalPresentationStyle() {
      requireNative(this, 'modalPresentationStyle');
      return nativeGet(this, 'modalPresentationStyle');
    }
    set modalPresentationStyle(value) {
      requireNative(this, 'modalPresentationStyle');
      nativeSet(this, 'modalPresentationStyle', value);
    }
    get modalTransitionStyle() {
      requireNative(this, 'modalTransitionStyle');
      return nativeGet(this, 'modalTransitionStyle');
    }
    set modalTransitionStyle(value) {
      requireNative(this, 'modalTransitionStyle');
      nativeSet(this, 'modalTransitionStyle', value);
    }
    // Once presented, the user can't swipe it away and can only leave through the exit you provide.
    // This is the "declared in advance" version of the synchronous
    // presentationControllerShouldDismiss: callback
    get isModalInPresentation() {
      requireNative(this, 'isModalInPresentation');
      return nativeGet(this, 'isModalInPresentation');
    }
    set isModalInPresentation(value) {
      requireNative(this, 'isModalInPresentation');
      nativeSet(this, 'isModalInPresentation', toBoolean(value));
    }

    // This page's configuration for the navigation bar, lazily created by the VC itself
    get navigationItem() { return nativeGetOwned(this, 'navigationItem'); }
    get navigationController() { return nativeGetOwned(this, 'navigationController'); }
    get parentViewController() { return nativeGetOwned(this, 'parentViewController'); }

    // ---- Trait collection ----
    // The environment this page is in: dark or light, the screen scale, the text size. Every read
    // gives the current values
    get traitCollection() { return nativeGetObject(this, 'traitCollection'); }
    // Forces this page (and everything inside it) to light or dark. 'unspecified' follows the
    // enclosing level
    get overrideUserInterfaceStyle() {
      requireNative(this, 'overrideUserInterfaceStyle');
      return nativeGet(this, 'overrideUserInterfaceStyle');
    }
    set overrideUserInterfaceStyle(value) {
      requireNative(this, 'overrideUserInterfaceStyle');
      nativeSet(this, 'overrideUserInterfaceStyle', value);
    }

    // ---- How it looks on the tab bar ----
    // If not set, the system creates one from the page's title; writing null also makes the system
    // create a new one
    get tabBarItem() { return nativeGetOwned(this, 'tabBarItem'); }
    set tabBarItem(value) {
      nativeSetObject(this, 'tabBarItem', value);
      // After writing null native has a newly created one, so read it again from the native truth
      // before recording the edge
      nativeGetOwned(this, 'tabBarItem');
    }
    get tabBarController() { return nativeGetOwned(this, 'tabBarController'); }

    // ---- Parent and child controllers: the set for writing your own container ----
    //
    // Adding a child page takes three statements, and UIKit only does the willMove in the first one
    // for you:
    //
    //     parent.addChildViewController(child);          // calls child.willMove(parent) internally
    //     parent.view.addSubview(child.view);
    //     child.didMoveToParentViewController(parent);   // you have to add this one yourself
    //
    // Removal is the reverse: you call willMove(null) yourself, and remove takes care of
    // didMove(null).
    // The ownership edges follow native: the parent controller holds its child controllers
    get childViewControllers() {
      return ownAll(this, 'childViewControllers',
                    nativeGetObjectArray(this, 'childViewControllers'));
    }
    addChildViewController(childController) {
      // If it already has a parent controller, UIKit detaches it from there first
      const from = parentControllerOf(childController);
      nativeCall(this, 'addChildViewController:', [childController]);
      disown(from, 'childViewControllers', childController);
      ownOne(this, 'childViewControllers', childController);
    }
    removeFromParentViewController() {
      const from = parentControllerOf(this);
      nativeCall(this, 'removeFromParentViewController', []);
      disown(from, 'childViewControllers', this);
    }
    // These two are only notifications and don't establish ownership. A null argument means "about
    // to leave the parent controller"
    willMoveToParentViewController(parent) {
      nativeCall(this, 'willMoveToParentViewController:', [parent === undefined ? null : parent]);
    }
    didMoveToParentViewController(parent) {
      nativeCall(this, 'didMoveToParentViewController:', [parent === undefined ? null : parent]);
    }
    // Leaves an extra margin beyond the safe area the system gives, in pt. When you draw your own
    // tab bar over a child page, use it to tell the child page "don't put anything in this strip at
    // the bottom"
    get additionalSafeAreaInsets() {
      requireNative(this, 'additionalSafeAreaInsets');
      return toInsets(nativeGet(this, 'additionalSafeAreaInsets'));
    }
    set additionalSafeAreaInsets(value) {
      requireNative(this, 'additionalSafeAreaInsets');
      nativeSet(this, 'additionalSafeAreaInsets',
                structArg(value, INSETS_FIELDS, 'additionalSafeAreaInsets'));
    }
  });

  // The root of the view tree. It must be bound to a scene: initWithWindowScene: is the only
  // initializer that isn't deprecated; init and initWithFrame: are both deprecated in iOS 26.
  // The root of the view tree.
  //
  // The scene argument is optional, with two uses:
  //   new UIWindow(scene)   all arguments given; the native object is created at once
  //                         (= initWithWindowScene:)
  //   new UIWindow()        the JS object exists first; the native object is created on
  //                         window.windowScene = scene
  //
  // The latter decouples "constructing" from "binding" without inventing new API: windowScene is
  // already a writable ObjC property, and a window without a scene is already a legitimate state in
  // ObjC (windowScene is nullable).
  // An "item" on a navigation bar or toolbar. It is neither a UIView nor a UIControl: it is a
  // description object, and UIKit draws the button from it.
  // Applies a constructor option through the class's own setter, not `this.x = …`: a subclass may
  // override the setter, and the runtime's own code doesn't go through members a subclass overrides
  function setAs(Cls, obj, key, value) {
    for (let p = Cls.prototype; p !== null; p = Object.getPrototypeOf(p)) {
      const desc = Object.getOwnPropertyDescriptor(p, key);
      if (desc !== undefined) { desc.set.call(obj, value); return; }
    }
  }

  const UIBarItem = defineNativeClass('UIBarItem', class UIBarItem extends NSObject {
    constructor() {
      super();
      // UIBarItem is an abstract base class with no usable init on the ObjC side, so it can't be
      // constructed
      if (nearestNative(new.target) === UIBarItem) {
        throw new TypeError(
          'Illegal constructor: UIBarItem is abstract; construct UIBarButtonItem instead');
      }
    }
    get title() { requireNative(this, 'title'); return nativeGet(this, 'title'); }
    set title(value) { requireNative(this, 'title'); nativeSet(this, 'title', toTextOrNull(value)); }
    get image() { return nativeGetOwned(this, 'image'); }
    set image(value) { nativeSetOwned(this, 'image', value); }
    get isEnabled() {
      requireNative(this, 'isEnabled');
      return nativeGet(this, 'isEnabled');
    }
    set isEnabled(value) {
      requireNative(this, 'isEnabled');
      nativeSet(this, 'isEnabled', toBoolean(value));
    }
    get tag() { requireNative(this, 'tag'); return nativeGet(this, 'tag'); }
    set tag(value) { requireNative(this, 'tag'); nativeSet(this, 'tag', toInteger(value, 'tag')); }
  });

  // A button on the navigation bar.
  //
  // Three flavors: { title }, { customView }, and the class method systemItem(name). systemItem can
  // only be given in init (ObjC has no matching writable property), so it is a class method, while
  // title / style and the like are just set as properties after construction.
  //
  // It isn't a UIControl, but target/action works the same way, so the event name stays UIButton's
  // click: switching between buttons and bar buttons shouldn't mean remembering two names.
  defineNativeClass('UIBarButtonItem', class UIBarButtonItem extends UIBarItem {
    constructor(options) {
      super();
      const o = options || {};
      constructNative(this, new.target, 'UIBarButtonItem',
                      o.customView == null ? [] : [o.customView]);
      if (o.title !== undefined) setAs(UIBarButtonItem, this, 'title', o.title);
      if (o.image !== undefined) setAs(UIBarButtonItem, this, 'image', o.image);
      if (o.style !== undefined) setAs(UIBarButtonItem, this, 'style', o.style);
      if (o.isEnabled !== undefined) setAs(UIBarButtonItem, this, 'isEnabled', o.isEnabled);
    }

    /** The twenty-odd items the system provides ('add', 'done', 'trash'…) */
    static systemItem(name) {
      return nativeClassCall('UIBarButtonItem', 'systemItemWithName:', [name]);
    }
    /** Flexible blank space for spacing */
    static flexibleSpace() {
      return nativeClassCall('UIBarButtonItem', 'flexibleSpaceItem', []);
    }
    /** Fixed-width blank space for spacing */
    static fixedSpace(width) {
      return nativeClassCall('UIBarButtonItem', 'fixedSpaceItemOfWidth:', [toNumber(width, 'width')]);
    }

    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    get style() { requireNative(this, 'style'); return nativeGet(this, 'style'); }
    set style(value) { requireNative(this, 'style'); nativeSet(this, 'style', value); }
    get width() { requireNative(this, 'width'); return nativeGet(this, 'width'); }
    set width(value) { requireNative(this, 'width'); nativeSet(this, 'width', toNumber(value, 'width')); }
    get isHidden() { requireNative(this, 'isHidden'); return nativeGet(this, 'isHidden'); }
    set isHidden(value) { requireNative(this, 'isHidden'); nativeSet(this, 'isHidden', toBoolean(value)); }
    get customView() { return nativeGetOwned(this, 'customView'); }
    set customView(value) { nativeSetOwned(this, 'customView', value); }
  });

  // The configuration for "this page" on the navigation bar. Not constructible: every
  // UIViewController comes with one.
  defineNativeClass('UINavigationItem', class UINavigationItem extends NSObject {
    constructor() {
      nativeOnly(new.target);
    }
    get title() { requireNative(this, 'title'); return nativeGet(this, 'title'); }
    set title(value) { requireNative(this, 'title'); nativeSet(this, 'title', toTextOrNull(value)); }
    // Subtitle, new in iOS 26
    get subtitle() { requireNative(this, 'subtitle'); return nativeGet(this, 'subtitle'); }
    set subtitle(value) { requireNative(this, 'subtitle'); nativeSet(this, 'subtitle', toTextOrNull(value)); }
    // The text on the next page's back button. Uses this page's title if not set
    get backButtonTitle() {
      requireNative(this, 'backButtonTitle');
      return nativeGet(this, 'backButtonTitle');
    }
    set backButtonTitle(value) {
      requireNative(this, 'backButtonTitle');
      nativeSet(this, 'backButtonTitle', toTextOrNull(value));
    }
    get hidesBackButton() {
      requireNative(this, 'hidesBackButton');
      return nativeGet(this, 'hidesBackButton');
    }
    set hidesBackButton(value) {
      requireNative(this, 'hidesBackButton');
      nativeSet(this, 'hidesBackButton', toBoolean(value));
    }
    // A custom view as the title. When set, title is ignored
    get titleView() { return nativeGetOwned(this, 'titleView'); }
    set titleView(value) { nativeSetOwned(this, 'titleView', value); }

    get leftBarButtonItems() {
      return ownAll(this, 'leftBarButtonItems',
                    nativeGetObjectArray(this, 'leftBarButtonItems'));
    }
    set leftBarButtonItems(value) {
      nativeSetObjectArray(this, 'leftBarButtonItems', value);
      ownAll(this, 'leftBarButtonItems',
             nativeGetObjectArray(this, 'leftBarButtonItems'));
    }
    get rightBarButtonItems() {
      return ownAll(this, 'rightBarButtonItems',
                    nativeGetObjectArray(this, 'rightBarButtonItems'));
    }
    set rightBarButtonItems(value) {
      nativeSetObjectArray(this, 'rightBarButtonItems', value);
      ownAll(this, 'rightBarButtonItems',
             nativeGetObjectArray(this, 'rightBarButtonItems'));
    }
  });

  // The page stack. Push pages on and pop them off; the back gesture and back button come from the
  // system.
  //
  // After the stack changes, ownAll rebuilds the ownership edges from the native truth: on the
  // native side the nav strongly holds every VC in the stack, so the JS side must have matching
  // edges; otherwise once JS drops its references the wrappers get collected, and reading
  // topViewController back gives a brand-new wrapper with all attached state and listeners lost.
  // ownAll is used instead of tracking pushes and pops one by one because its meaning is exactly
  // "rebuild the whole level from the native truth", treating pop / popTo / popToRoot /
  // setViewControllers alike. The one exception: in the middle of a transition it only adds and
  // never removes; see kSyncStack.
  defineNativeClass('UINavigationController',
                    class UINavigationController extends UIViewController {
    constructor(rootViewController) {
      super();
      constructNative(this, new.target, 'UINavigationController',
                      rootViewController == null ? [] : [rootViewController]);
      this[kSyncStack]();
      // JS isn't the only one changing the stack: tapping back and swiping back act on UIKit
      // directly. A permanent subscription to an internal event rebuilds the ownership edges
      // whenever the stack changes, regardless of whether anyone listens to show
      native.subscribe(this[kHandle], '@stack', true);
    }

    // All the events are on UINavigationControllerDelegate, the same structure as scrolling
    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    // After the stack changes, reread the native truth, rebuild the ownership edges and return
    // native's stack.
    //
    // In the middle of a transition it only adds and never removes. When a page is popped UIKit
    // removes it from viewControllers right away, but the transition isn't over: it is still moving
    // on screen, disappear hasn't arrived, and a swipe back may still be cancelled, putting it back
    // on the stack. Releasing it per the stack at that point would let GC take the wrapper, losing
    // its listeners and attached data. When the transition ends (completed or cancelled) native
    // reports @stack again; no transition is in progress then, so the whole level is rebuilt from
    // the stack
    [kSyncStack]() {
      const stack = nativeGetObjectArray(this, 'viewControllers');
      if (nativeGet(this, '@inTransition')) {
        for (const viewController of stack) ownOne(this, 'viewControllers', viewController);
      } else {
        ownAll(this, 'viewControllers', stack);
      }
      return stack;
    }

    get viewControllers() { return this[kSyncStack](); }
    set viewControllers(value) {
      nativeSetObjectArray(this, 'viewControllers', value);
      this[kSyncStack]();
    }
    get topViewController() { return nativeGetOwned(this, 'topViewController'); }
    get visibleViewController() {
      return nativeGetOwned(this, 'visibleViewController');
    }

    pushViewController(viewController, options) {
      const o = options || {};
      nativeCall(this, 'pushViewController:animated:', [viewController, !!o.animated]);
      this[kSyncStack]();
    }
    // Returns the popped page; null when the bottom of the stack can't be popped
    popViewController(options) {
      const o = options || {};
      const popped = nativeCallObject(this, 'popViewControllerAnimated:', [!!o.animated]);
      this[kSyncStack]();
      return popped;
    }
    popToViewController(viewController, options) {
      const o = options || {};
      const popped = nativeCallObjectArray(
        this, 'popToViewController:animated:', [viewController, !!o.animated]);
      this[kSyncStack]();
      return popped;
    }
    popToRootViewController(options) {
      const o = options || {};
      const popped = nativeCallObjectArray(
        this, 'popToRootViewControllerAnimated:', [!!o.animated]);
      this[kSyncStack]();
      return popped;
    }
    // Replaces the whole stack. The array is passed as one handle per element, followed by animated
    setViewControllers(viewControllers, options) {
      const o = options || {};
      nativeCallObjectArray(this, 'setViewControllers:animated:',
                            [...Array.from(viewControllers), !!o.animated]);
      this[kSyncStack]();
    }

    get isNavigationBarHidden() {
      requireNative(this, 'isNavigationBarHidden');
      return nativeGet(this, 'isNavigationBarHidden');
    }
    set isNavigationBarHidden(value) {
      requireNative(this, 'isNavigationBarHidden');
      nativeSet(this, 'isNavigationBarHidden', toBoolean(value));
    }
    setNavigationBarHidden(hidden, options) {
      const o = options || {};
      nativeCall(this, 'setNavigationBarHidden:animated:', [!!hidden, !!o.animated]);
    }
  });

  defineNativeClass('UIWindow', class UIWindow extends UIView {
    constructor(scene) {
      super();
      // Ownership is "the scene holds the window": UIWindow.windowScene is weak in the header, and
      // what really holds windows is UIWindowScene.windows. So the mirror records it on the scene
      // side.
      if (scene != null) {
        constructNative(this, new.target, 'UIWindow', [scene]);
        ownOne(scene, 'windows', this);
      }
    }

    // Changing the scene changes where it is displayed. A typical app binds once for good; the case
    // for changing it is moving a window to an external display (it replaces the deprecated
    // setScreen:).
    // The first assignment also triggers creation of the native object.
    get windowScene() {
      return this[kHandle] === undefined ? null : nativeGetObject(this, 'windowScene');
    }
    set windowScene(value) {
      if (this[kHandle] === undefined) {
        if (value != null) {
          // This isn't inside a constructor, so new.target is undefined; pass the class itself
          constructNative(this, UIWindow, 'UIWindow', [value]);
          ownOne(value, 'windows', this);
        }
        return;
      }
      const old = nativeGetObject(this, 'windowScene');
      nativeSetObject(this, 'windowScene', value);
      disown(old, 'windows', this);
      ownOne(value, 'windows', this);
    }

    // The window's only content entry point; without it there is no content
    get rootViewController() {
      requireNative(this, 'rootViewController');
      return nativeGetOwned(this, 'rootViewController');
    }
    set rootViewController(value) {
      requireNative(this, 'rootViewController');
      nativeSetOwned(this, 'rootViewController', value);
    }

    // Stacking order among multiple windows. The keyboard and alerts are windows with higher levels
    get windowLevel() {
      requireNative(this, 'windowLevel');
      return nativeGet(this, 'windowLevel');
    }
    set windowLevel(value) {
      requireNative(this, 'windowLevel');
      nativeSet(this, 'windowLevel', toNumber(value, 'windowLevel'));
    }

    get isKeyWindow() {
      requireNative(this, 'isKeyWindow');
      return nativeGet(this, 'isKeyWindow');
    }
    get canBecomeKeyWindow() {
      requireNative(this, 'canBecomeKeyWindow');
      return nativeGet(this, 'canBecomeKeyWindow');
    }

    // A UIWindow created in code is hidden=YES by default; without calling this the screen is black
    makeKeyAndVisible() {
      requireNative(this, 'makeKeyAndVisible()');
      nativeCallVoid(this, 'makeKeyAndVisible');
    }
    makeKeyWindow() {
      requireNative(this, 'makeKeyWindow()');
      nativeCallVoid(this, 'makeKeyWindow');
    }
  });

  // ---------- Tabs ----------
  //
  // The tab bar at the bottom. It uses the classic viewControllers approach: iOS 18's UITab needs a
  // callback that returns a page synchronously at construction, which can't be done yet.
  //
  // How each page looks on the tab bar is decided by **the page's own** tabBarItem, not by a
  // property of the tab controller.

  // One slot on the tab bar. title / image / isEnabled / tag are inherited from UIBarItem
  defineNativeClass('UITabBarItem', class UITabBarItem extends UIBarItem {
    constructor(options) {
      super();
      const o = options === undefined || options === null ? {} : options;
      constructNative(this, new.target, 'UITabBarItem', []);
      if (has(o, 'title')) setAs(UITabBarItem, this, 'title', o.title);
      if (has(o, 'image')) setAs(UITabBarItem, this, 'image', o.image);
      if (has(o, 'selectedImage')) setAs(UITabBarItem, this, 'selectedImage', o.selectedImage);
      if (has(o, 'tag')) setAs(UITabBarItem, this, 'tag', o.tag);
      if (has(o, 'badgeValue')) setAs(UITabBarItem, this, 'badgeValue', o.badgeValue);
      if (has(o, 'badgeColor')) setAs(UITabBarItem, this, 'badgeColor', o.badgeColor);
    }
    // A different image when selected. Uses image if not set
    get selectedImage() { return nativeGetOwned(this, 'selectedImage'); }
    set selectedImage(value) { nativeSetOwned(this, 'selectedImage', value); }
    // The badge in the top-right corner. null means no badge; the empty string is a dot without
    // text
    get badgeValue() { requireNative(this, 'badgeValue'); return nativeGet(this, 'badgeValue'); }
    set badgeValue(value) {
      requireNative(this, 'badgeValue');
      nativeSet(this, 'badgeValue', toTextOrNull(value));
    }
    get badgeColor() {
      requireNative(this, 'badgeColor');
      return colorString(nativeGetOwned(this, 'badgeColor'));
    }
    set badgeColor(value) {
      requireNative(this, 'badgeColor');
      if (value === null || value === undefined) { nativeSetOwned(this, 'badgeColor', null); return; }
      const color = colorArg(value, 'badgeColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'badgeColor', color);
    }
  });

  // The tab bar itself. Only two colors are exposed: what is inside it is managed by the tab
  // controller, and in the header's words changing its contents directly throws an exception
  defineNativeClass('UITabBar', class UITabBar extends UIView {
    constructor() {
      super();
      nativeOnly(new.target);
    }
    // Color of the selected slot. null follows the system (blue by default)
    get tintColor() {
      requireNative(this, 'tintColor');
      return colorString(nativeGetOwned(this, 'tintColor'));
    }
    set tintColor(value) {
      requireNative(this, 'tintColor');
      if (value === null || value === undefined) { nativeSetOwned(this, 'tintColor', null); return; }
      const color = colorArg(value, 'tintColor');
      if (color === undefined) return;
      nativeSetOwned(this, 'tintColor', color);
    }
    // Color of the unselected slots
    get unselectedItemTintColor() {
      requireNative(this, 'unselectedItemTintColor');
      return colorString(nativeGetOwned(this, 'unselectedItemTintColor'));
    }
    set unselectedItemTintColor(value) {
      requireNative(this, 'unselectedItemTintColor');
      if (value === null || value === undefined) {
        nativeSetOwned(this, 'unselectedItemTintColor', null);
        return;
      }
      const color = colorArg(value, 'unselectedItemTintColor');
      if (color === undefined) return;
      nativeSetOwned(this, 'unselectedItemTintColor', color);
    }
  });

  defineNativeClass('UITabBarController',
                    class UITabBarController extends UIViewController {
    constructor() {
      super();
      constructNative(this, new.target, 'UITabBarController', []);
    }

    // The events are on UITabBarControllerDelegate, the same structure as navigation
    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    // Ownership edges: the tab controller holds each of its pages. After every write the whole
    // level is rebuilt from the native truth, the same as the navigation stack. The system never
    // adds or removes pages by itself (in "More" the user can only reorder), so no permanent
    // internal event is needed
    get viewControllers() {
      return ownAll(this, 'viewControllers', nativeGetObjectArray(this, 'viewControllers'));
    }
    set viewControllers(value) {
      nativeSetObjectArray(this, 'viewControllers', value);
      ownAll(this, 'viewControllers', nativeGetObjectArray(this, 'viewControllers'));
    }
    setViewControllers(viewControllers, options) {
      const o = options || {};
      nativeCallObjectArray(this, 'setViewControllers:animated:',
                            [...Array.from(viewControllers || []), !!o.animated]);
      ownAll(this, 'viewControllers', nativeGetObjectArray(this, 'viewControllers'));
    }

    // The index. -1 when there are no pages, or when the system's "More" is selected
    get selectedIndex() { requireNative(this, 'selectedIndex'); return nativeGet(this, 'selectedIndex'); }
    set selectedIndex(value) {
      requireNative(this, 'selectedIndex');
      nativeSet(this, 'selectedIndex', toInteger(value, 'selectedIndex'));
    }
    // The selected page. It is already in viewControllers, so no separate ownership edge is
    // recorded here
    get selectedViewController() { return nativeGetObject(this, 'selectedViewController'); }
    set selectedViewController(value) { nativeSetObject(this, 'selectedViewController', value); }

    get tabBar() { return nativeGetOwned(this, 'tabBar'); }
    get isTabBarHidden() {
      requireNative(this, 'isTabBarHidden');
      return nativeGet(this, 'isTabBarHidden');
    }
    set isTabBarHidden(value) {
      requireNative(this, 'isTabBarHidden');
      nativeSet(this, 'isTabBarHidden', toBoolean(value));
    }
    setTabBarHidden(hidden, options) {
      const o = options || {};
      nativeCall(this, 'setTabBarHidden:animated:', [toBoolean(hidden), !!o.animated]);
    }
    // Whether the tab bar shrinks into a small strip when content scrolls down (added in iOS 26)
    get tabBarMinimizeBehavior() {
      requireNative(this, 'tabBarMinimizeBehavior');
      return nativeGet(this, 'tabBarMinimizeBehavior');
    }
    set tabBarMinimizeBehavior(value) {
      requireNative(this, 'tabBarMinimizeBehavior');
      nativeSet(this, 'tabBarMinimizeBehavior', value);
    }
  });

  // Events with a native-object payload; the field name depends on the type.
  //
  // The test for whether an event carries data is **whether that information can be read from the
  // object**: a scroll position can be read from contentOffset, so scroll carries nothing (which is
  // what lets it be merged without loss); navigation's "which page" can't be read from the nav at
  // the moment of beforeshow (topViewController hasn't switched yet), so it is carried.
  // When the payload isn't a dictionary (a native object, a boolean, a piece of text), which field
  // it goes on. Keyed by event class (native names the class when it fires an event), not by event
  // name: names like stop, error and message are too generic
  const payloadField = new Map([
    ['UINavigationControllerEvent', 'viewController'],
    ['UITabBarControllerEvent', 'viewController'],
    ['UITraitChangeEvent', 'previousTraitCollection'],
    ['CAAnimationEvent', 'finished'],
    ['CADisplayLinkEvent', 'frame'],
    ['MessageEvent', 'data'],
    ['ErrorEvent', 'message'],
  ]);

  // Native calls back here when it wants to dispatch an event to a particular object itself (scene
  // lifecycle events go this way)
  const alwaysEmitted = new Set(['UIWindow', 'WebSocket']);
  //
  // Return value: whether a listener canceled the event's default action. Only the events in the
  // table below are cancelable: native has deferred the default action until after this dispatch,
  // so preventDefault() really can stop it. For other native events the default action is long done
  // by the time they happen; they are created not cancelable, and preventDefault() silently has no
  // effect, per the standard
  const cancelableNativeEvents = new Set(['will-navigate']);
  // When an event's fields need converting to another type, register a converter here: event class
  // name -> (init, the object firing the event) => init. The text field's beforeinput uses it to
  // turn range into an NSRange. Unregistered ones are used as is; values that are exactly { x, y }
  // are first all turned into CGPoint
  const eventFieldConverters = new Map();
  ctx.eventFieldConverters = eventFieldConverters;
  // Keyboard: the two positions are CGRects
  eventFieldConverters.set('UIScreenKeyboardEvent', (init) => ({
    ...init, frame: toRect(init.frame), previousFrame: toRect(init.previousFrame),
  }));
  // WebSocket messages: origin is the origin of the connection URL, per the Web
  eventFieldConverters.set('MessageEvent', (init, socket) => {
    let origin = '';
    try { origin = new URL(socket.url).origin; } catch (err) { origin = ''; }
    return { ...init, origin };
  });
  // The preload script threw while running: provide the path and the error, per Electron
  eventFieldConverters.set('WebContentsPreloadErrorEvent', (init, contents) => ({
    preloadPath: preloadPaths.get(contents) || '',
    error: new Error(typeof init.message === 'string' ? init.message : ''),
  }));
  // A domain's own internal events: names start with @, they aren't dispatched to listeners but
  // handed straight to the registered handler (wrapper, payload). For cases where "the system asks
  // for something on the spot": native fires an @-prefixed event with NacreEmitEventSync and the
  // handler hands the thing back to native right away (that is how the list's cellProvider is
  // wired). Exceptions thrown by the handler are reported through application's error event, like
  // uncaught exceptions
  const internalEventHandlers = new Map();
  ctx.internalEventHandlers = internalEventHandlers;
  // cancelable: native says it is **waiting for the answer on the spot** for this dispatch (a
  // synchronous callback, see NacreEmitEventSync), so the event is created cancelable and
  // preventDefault() really can stop it
  //
  // eventClass: native says which class to build this event with (only events with fields have
  // one). The fields come from the payload and are passed to that class's constructor as init
  native.setObjectEventSink(function (wrapper, type, payload, rebuilt, cancelable, answerField,
                                      eventClass) {
    // The two internal events the runtime subscribes to itself: the system changed an ownership
    // relationship on its own, and the mirror has to follow.
    // Not dispatched to listeners
    if (type === '@stack') {
      // The user tapped back or swiped back: rebuild the stack edge from the native truth
      wrapper[kSyncStack]();
      return false;
    }
    if (type === '@dismissed') {
      // The user swiped the modal page away: the page presenting it no longer holds it
      const presenter = presenterOf.get(wrapper);
      presenterOf.delete(wrapper);
      syncPresented(presenter);
      return false;
    }
    // The wrapper was built just for this dispatch, which means the original was collected, and the
    // listeners attached to it are gone too, so this event reaches nobody. Normally this shouldn't
    // happen: a native object that is still firing events is held by someone, yet the mirror has no
    // matching edge. Print it rather than stay silent
    //
    // Windows and WebSocket are exceptions: native always fires their events whether or not anyone
    // subscribed. JS has never touched the system's own windows (the keyboard's and the like), so
    // their wrapper is naturally new on the first event
    if (rebuilt && !alwaysEmitted.has(wrapper.constructor.name)) {
      console.warn('[Nacre] ' + wrapper.constructor.name + ' fired "' + type +
                   '" after its JS wrapper was collected; its listeners are gone ' +
                   'and this event was dropped. Keep a reference to the object, ' +
                   'or report this if it is still on screen.');
    }
    const internal = internalEventHandlers.get(type);
    if (internal !== undefined) {
      internal(wrapper, payload);
      return false;
    }
    if (type === '@cookies-changed') {
      // The system says a partition's cookies changed. The event is dispatched on that partition's
      // cookies object and carries no data: the system doesn't say which one
      const jar = sessionCookies.get(wrapper);
      if (jar !== undefined) dispatchEventOn(jar, new Event('changed'));
      return false;
    }
    if (type === '@ipc-invoke') {
      // The web page called ipcRenderer.invoke once. Not an event but a request: find the handler
      // and reply
      answerInvoke(wrapper, payload);
      return false;
    }
    let EventClass = Event;
    if (typeof eventClass === 'string') {
      const found = ctx.eventClasses.get(eventClass);
      if (found !== undefined) {
        EventClass = found;
      } else {
        console.warn('[Nacre] the native side fired "' + type + '" as ' + eventClass +
                     ', which is not a known event class; dispatching a plain Event');
      }
    }
    // Payload -> init. Each entry of a dictionary is a field ({ x, y } becomes a CGPoint); any
    // other payload goes on the field this class registered
    /** @type {Record<string, unknown>} */
    let init = {};
    if (payload !== undefined && payload !== null) {
      const field = payloadField.get(eventClass);
      if (field !== undefined) {
        init[field] = payload;
      } else if (typeof payload === 'object' && Object.getPrototypeOf(payload) === Object.prototype) {
        for (const key of Object.keys(payload)) {
          const value = payload[key];
          const isPoint = value !== null && typeof value === 'object' &&
                          Object.keys(value).length === 2 &&
                          typeof value.x === 'number' && typeof value.y === 'number';
          init[key] = isPoint ? toPoint(value) : value;
        }
      }
    }
    const convert = eventFieldConverters.get(eventClass);
    if (convert !== undefined) init = convert(init, wrapper);
    init.cancelable = cancelable === true || cancelableNativeEvents.has(type);
    const event = new EventClass(type, init);
    dispatchEventOn(wrapper, event);
    if (typeof answerField === 'string') {
      // What goes back to native is plain data: structs are encoded by their fields (CGPoint's x
      // and y are its own enumerable properties), everything else as is. Native checks whether the
      // shape is right
      const answer = event[answerField];
      return answer === undefined ? null : answer;
    }
    // The WebSocket closed: the system no longer holds it, so let go here too. Done after dispatch,
    // since listeners still use it. A failed connection also ends up here: native always follows
    // error with a close
    if (wrapper instanceof WebSocketClass && type === 'close') {
      disown(ctx.application, 'webSockets', wrapper);
    }
    return event.defaultPrevented;
  });

  // C++ calls back here when it needs to build a wrapper object. For the same native pointer C++
  // reuses the existing wrapper, so === holds.
  //
  // **It doesn't go through the constructor.** The factory only needs "a wrapper with an event
  // table and a handle", and native classes' constructors do nothing on this path anyway. Going
  // through it would require a global "construction allowed now" switch, and that switch is a
  // boolean: not reentrant, and once stuck at true every later `new` would silently return an empty
  // shell; global, permanent and silent.
  native.setWrapperFactory(function (className, handle) {
    const Cls = nativeClasses[className];
    if (Cls === undefined) return null;
    const wrapper = initWrapper(Object.create(Cls.prototype));
    Object.defineProperty(wrapper, kHandle, { value: handle });
    return wrapper;
  });


})
