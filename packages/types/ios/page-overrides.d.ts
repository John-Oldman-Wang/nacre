// Page override points: orientation and status bar; plus the scene's geometry, rotation and the
// current state of the status bar.
//
// In UIKit these can only be obtained by overriding in a UIViewController subclass. The runtime
// presets one subclass each for UIViewController, UINavigationController and UITabBarController:
// orientation and status bar are writable properties in JS (the runtime answers on the page's
// behalf when the system asks).

/** One interface orientation. */
type UIInterfaceOrientation = 'unknown' | 'portrait' | 'portraitUpsideDown' | 'landscapeLeft' | 'landscapeRight';

/**
 * A name in a set of orientations. `landscape`, `all` and `allButUpsideDown` are collective
 * names for several orientations; they are accepted when writing and read back split into
 * individual orientations.
 */
type UIInterfaceOrientationMaskName =
  | 'portrait'
  | 'portraitUpsideDown'
  | 'landscapeLeft'
  | 'landscapeRight'
  | 'landscape'
  | 'all'
  | 'allButUpsideDown';

/**
 * The status bar style: `'darkContent'` is black text, `'lightContent'` is white text, `'default'`
 * follows dark and light mode.
 */
type UIStatusBarStyle = 'default' | 'lightContent' | 'darkContent';

interface UIViewController {
  /**
   * The orientations this page allows. When not written, the system default: all four
   * orientations.
   * Writing it makes the runtime tell the system to ask again; an empty array or unknown names
   * have no effect and log a warning.
   */
  get supportedInterfaceOrientations(): UIInterfaceOrientation[];
  set supportedInterfaceOrientations(value: readonly UIInterfaceOrientationMaskName[]);
  /** The orientation this page starts in when presented full screen. */
  preferredInterfaceOrientationForPresentation: UIInterfaceOrientation;
  /**
   * Prefers the orientation to be locked (iOS 26). The system only locks it when the scene fills
   * the screen and is not covered.
   */
  prefersInterfaceOrientationLocked: boolean;
  /** Prefers the status bar to be hidden. */
  prefersStatusBarHidden: boolean;
  /** The preferred status bar style. */
  preferredStatusBarStyle: UIStatusBarStyle;

  /**
   * Tells the system to ask again for the allowed orientations. Writing
   * `supportedInterfaceOrientations` already makes the runtime call it.
   */
  setNeedsUpdateOfSupportedInterfaceOrientations(): void;
  /**
   * Tells the system to ask again about the status bar. Writing either status bar property already
   * makes the runtime call it.
   */
  setNeedsStatusBarAppearanceUpdate(): void;
  /**
   * Tells the system to ask again whether to lock orientation. Writing
   * `prefersInterfaceOrientationLocked` already makes the runtime call it.
   */
  setNeedsUpdateOfPrefersInterfaceOrientationLocked(): void;
}

/**
 * The scene's geometry: orientation and whether it is locked. The values as of the read. Cannot be
 * created with `new`.
 */
declare class UIWindowSceneGeometry extends NSObject {
  private constructor();
  readonly interfaceOrientation: UIInterfaceOrientation;
  readonly isInterfaceOrientationLocked: boolean;
  readonly isInteractivelyResizing: boolean;
}

/** Preferences when requesting rotation: which orientations are wanted. */
declare class UIWindowSceneGeometryPreferencesIOS extends NSObject {
  /** No orientations means "no preference"; an unknown orientation name throws `TypeError`. */
  constructor(interfaceOrientations?: readonly UIInterfaceOrientationMaskName[]);
  get interfaceOrientations(): UIInterfaceOrientation[];
  set interfaceOrientations(value: readonly UIInterfaceOrientationMaskName[]);
}

/**
 * How the status bar looks right now. Read it from `scene.statusBarManager`. Cannot be created with
 * `new`.
 */
declare class UIStatusBarManager extends NSObject {
  private constructor();
  readonly isStatusBarHidden: boolean;
  readonly statusBarStyle: UIStatusBarStyle;
  /** The area the status bar occupies, in pt. Zero height when hidden. */
  readonly statusBarFrame: CGRect;
}

/**
 * The scene's `geometrychange` event. Dispatched synchronously: the listener runs inside the
 * rotation animation. Not cancelable.
 */
declare class UIWindowSceneGeometryChangeEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UIWindowSceneGeometryChangeEvent, 'previousInterfaceOrientation'>>);
  /**
   * The orientation before the change. Read the current orientation from `scene.effectiveGeometry`.
   */
  readonly previousInterfaceOrientation: UIInterfaceOrientation;
}

// Merged into the scene's event map
interface UIWindowSceneEventMap {
  'geometrychange': UIWindowSceneGeometryChangeEvent;
}

interface UIWindowScene {
  /** The scene's current geometry. Each read returns a new copy. */
  readonly effectiveGeometry: UIWindowSceneGeometry;
  /** How the status bar looks right now. */
  readonly statusBarManager: UIStatusBarManager;
  /**
   * Requests rotation to an orientation. Resolves immediately when already in one of the
   * preferred orientations; rejects when the system refuses (the orientation is not allowed);
   * otherwise resolves once the orientation has actually changed. Throws `TypeError` immediately
   * when the preferences have no orientation or the argument is not a preferences object.
   */
  requestGeometryUpdateWithPreferences(preferences: UIWindowSceneGeometryPreferencesIOS): Promise<void>;
}
