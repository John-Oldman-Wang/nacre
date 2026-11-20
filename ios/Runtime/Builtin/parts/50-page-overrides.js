// Override points of pages: orientation and the status bar; the scene's geometry, rotation and the
// current status bar state.
//
// In UIKit, orientation and the status bar are getters that page subclasses override; here they are
// writable properties: native stores the written value and answers for the page when the system
// asks (the native side is in NacrePageOverrides.mm: the three page kinds you can `new` are native
// subclasses the runtime provides, and they override those getters; writing them on system pages
// throws).
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    constructNative,
    define,
    defineNativeClass,
    kSubscribe,
    nativeCall,
    nativeCallVoid,
    nativeGet,
    nativeGetObject,
    nativeGetOwned,
    nativeOnly,
    nativeSet,
    requireNative,
    subscribeNative,
    toBoolean,
    toRect,
  } = ctx;

  // ---- Pages: five override points and three methods that "tell the system to ask again" ----
  // The orientation array, orientation names and status bar style are handed to native as is: a
  // wrong value makes it print a warning, and the value stays unchanged
  Object.defineProperty(UIViewController.prototype, 'supportedInterfaceOrientations', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'supportedInterfaceOrientations'); return nativeGet(this, 'supportedInterfaceOrientations'); },
    set(value) { requireNative(this, 'supportedInterfaceOrientations'); nativeSet(this, 'supportedInterfaceOrientations', value); },
  });
  Object.defineProperty(UIViewController.prototype, 'preferredInterfaceOrientationForPresentation', {
    configurable: true,
    enumerable: false,
    get() {
      requireNative(this, 'preferredInterfaceOrientationForPresentation');
      return nativeGet(this, 'preferredInterfaceOrientationForPresentation');
    },
    set(value) {
      requireNative(this, 'preferredInterfaceOrientationForPresentation');
      nativeSet(this, 'preferredInterfaceOrientationForPresentation', value);
    },
  });
  Object.defineProperty(UIViewController.prototype, 'prefersInterfaceOrientationLocked', {
    configurable: true,
    enumerable: false,
    get() {
      requireNative(this, 'prefersInterfaceOrientationLocked');
      return nativeGet(this, 'prefersInterfaceOrientationLocked');
    },
    set(value) {
      requireNative(this, 'prefersInterfaceOrientationLocked');
      nativeSet(this, 'prefersInterfaceOrientationLocked', toBoolean(value));
    },
  });
  Object.defineProperty(UIViewController.prototype, 'prefersStatusBarHidden', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'prefersStatusBarHidden'); return nativeGet(this, 'prefersStatusBarHidden'); },
    set(value) { requireNative(this, 'prefersStatusBarHidden'); nativeSet(this, 'prefersStatusBarHidden', toBoolean(value)); },
  });
  Object.defineProperty(UIViewController.prototype, 'preferredStatusBarStyle', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'preferredStatusBarStyle'); return nativeGet(this, 'preferredStatusBarStyle'); },
    set(value) { requireNative(this, 'preferredStatusBarStyle'); nativeSet(this, 'preferredStatusBarStyle', value); },
  });
  define(UIViewController.prototype, 'setNeedsUpdateOfSupportedInterfaceOrientations', function setNeedsUpdateOfSupportedInterfaceOrientations() {
    requireNative(this, 'setNeedsUpdateOfSupportedInterfaceOrientations');
    nativeCallVoid(this, 'setNeedsUpdateOfSupportedInterfaceOrientations');
  });
  define(UIViewController.prototype, 'setNeedsStatusBarAppearanceUpdate', function setNeedsStatusBarAppearanceUpdate() {
    requireNative(this, 'setNeedsStatusBarAppearanceUpdate');
    nativeCallVoid(this, 'setNeedsStatusBarAppearanceUpdate');
  });
  define(UIViewController.prototype, 'setNeedsUpdateOfPrefersInterfaceOrientationLocked', function setNeedsUpdateOfPrefersInterfaceOrientationLocked() {
    requireNative(this, 'setNeedsUpdateOfPrefersInterfaceOrientationLocked');
    nativeCallVoid(this, 'setNeedsUpdateOfPrefersInterfaceOrientationLocked');
  });

  // ---- Scenes: geometry, the current status bar state, requesting rotation, geometrychange ----
  Object.defineProperty(UIWindowScene.prototype, 'effectiveGeometry', {
    configurable: true,
    enumerable: false,
    // Every read gives a new one: it is the value at the moment of reading
    get() { requireNative(this, 'effectiveGeometry'); return nativeGetObject(this, 'effectiveGeometry'); },
  });
  Object.defineProperty(UIWindowScene.prototype, 'statusBarManager', {
    configurable: true,
    enumerable: false,
    // The system object always stays with the scene, and the scene holds its wrapper
    get() { requireNative(this, 'statusBarManager'); return nativeGetOwned(this, 'statusBarManager'); },
  });
  // Already one of the preferred orientations: resolve right away. The system refuses (the error
  // handler is called on the spot): reject. Otherwise resolve once geometrychange turns the
  // orientation into one of the preferred ones. Modeled on the Web's screen.orientation.lock()
  define(UIWindowScene.prototype, 'requestGeometryUpdateWithPreferences',
         function requestGeometryUpdateWithPreferences(preferences) {
    requireNative(this, 'requestGeometryUpdateWithPreferences');
    if (!(preferences instanceof UIWindowSceneGeometryPreferencesIOS)) {
      throw new TypeError('requestGeometryUpdateWithPreferences needs a UIWindowSceneGeometryPreferencesIOS');
    }
    const wanted = preferences.interfaceOrientations;
    if (wanted.length === 0) {
      throw new TypeError('requestGeometryUpdateWithPreferences: the preferences have no interfaceOrientations');
    }
    const scene = this;
    if (wanted.includes(scene.effectiveGeometry.interfaceOrientation)) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const onChange = () => {
        if (!wanted.includes(scene.effectiveGeometry.interfaceOrientation)) return;
        scene.removeEventListener('geometrychange', onChange);
        resolve();
      };
      scene.addEventListener('geometrychange', onChange);
      const refused = nativeCall(scene, 'requestGeometryUpdateWithPreferences:', [preferences]);
      if (refused !== null) {
        scene.removeEventListener('geometrychange', onChange);
        const error = /** @type {Error & { code?: number }} */ (new Error(refused.message));
        error.code = refused.code;
        reject(error);
      }
    });
  });
  // The scene's hook only reports traitchange to native. geometrychange needs it too: native
  // dispatches it only to scenes that subscribed
  const sceneSubscribe = UIWindowScene.prototype[kSubscribe];
  define(UIWindowScene.prototype, kSubscribe, function (type, on) {
    if (type === 'geometrychange') {
      subscribeNative(this, type, on);
      return;
    }
    sceneSubscribe.call(this, type, on);
  });

  defineNativeClass('UIWindowSceneGeometry', class UIWindowSceneGeometry extends NSObject {
    constructor() { nativeOnly(new.target); }
    get interfaceOrientation() { requireNative(this, 'interfaceOrientation'); return nativeGet(this, 'interfaceOrientation'); }
    get isInterfaceOrientationLocked() {
      requireNative(this, 'isInterfaceOrientationLocked');
      return nativeGet(this, 'isInterfaceOrientationLocked');
    }
    get isInteractivelyResizing() {
      requireNative(this, 'isInteractivelyResizing');
      return nativeGet(this, 'isInteractivelyResizing');
    }
  });

  defineNativeClass('UIStatusBarManager', class UIStatusBarManager extends NSObject {
    constructor() { nativeOnly(new.target); }
    get isStatusBarHidden() { requireNative(this, 'isStatusBarHidden'); return nativeGet(this, 'isStatusBarHidden'); }
    get statusBarStyle() { requireNative(this, 'statusBarStyle'); return nativeGet(this, 'statusBarStyle'); }
    get statusBarFrame() { requireNative(this, 'statusBarFrame'); return toRect(nativeGet(this, 'statusBarFrame')); }
  });

  defineNativeClass('UIWindowSceneGeometryPreferencesIOS',
                    class UIWindowSceneGeometryPreferencesIOS extends NSObject {
    // An array of orientation names; omitted means "no preference". Wrong names throw here (a
    // constructor argument)
    constructor(interfaceOrientations) {
      super();
      constructNative(this, new.target, 'UIWindowSceneGeometryPreferencesIOS',
                      [interfaceOrientations === undefined ? null : interfaceOrientations]);
    }
    get interfaceOrientations() {
      requireNative(this, 'interfaceOrientations');
      return nativeGet(this, 'interfaceOrientations');
    }
    set interfaceOrientations(value) {
      requireNative(this, 'interfaceOrientations');
      nativeSet(this, 'interfaceOrientations', value);
    }
  });
})
