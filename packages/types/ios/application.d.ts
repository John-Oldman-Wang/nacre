// application on iOS: the Application class, its events, and the event classes that carry a
// scene. The rest of the upper layer that both platforms share (the Web standards, native
// modules, console…) is in ../nacre.d.ts; application.nativeModules is declared there too and
// merged into this class.

/**
 * The foreground/background state aggregated across all scenes. For a single scene's state, see
 * UIWindowScene.activationState.
 */
type ApplicationState = 'active' | 'inactive' | 'background' | 'unknown';

type BackgroundRefreshStatus = 'restricted' | 'denied' | 'available' | 'unknown';

type LayoutDirection = 'ltr' | 'rtl';

/** Events that can be listened to on application. */
type ApplicationEventType =
  // Lifecycle
  | 'active'
  | 'inactive'
  | 'foreground'
  | 'background'
  | 'beforeterminate'
  // Scene connected / disconnected; the event object carries scene
  | 'sceneconnect'
  | 'scenedisconnect'
  // Another app or a link opened this app; the event object is an OpenURLEvent
  | 'openurl'
  // System state changes
  | 'memorywarning'
  | 'screenshot'
  | 'significanttimechange'
  | 'contentsizecategorychange'
  // The user changed regional settings (currency, number and date formats…); read
  // NSLocale.currentLocale again
  | 'localechange'
  | 'protecteddataavailable'
  | 'protecteddataunavailable'
  | 'backgroundrefreshstatuschange'
  // Global error outlets
  | 'error'
  | 'unhandledrejection'
  | 'rejectionhandled';

/** The event object carried by sceneconnect / scenedisconnect. */
declare class SceneEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<SceneEvent, 'scene'>>);
  readonly scene: UIWindowScene;
}

/**
 * The event object for each event name on application. `addEventListener` types the callback's
 * argument by it.
 */
interface ApplicationEventMap {
  'active': Event;
  'inactive': Event;
  'foreground': Event;
  'background': Event;
  'beforeterminate': Event;
  'sceneconnect': SceneEvent;
  'scenedisconnect': SceneEvent;
  'openurl': OpenURLEvent;
  'memorywarning': Event;
  'screenshot': Event;
  'significanttimechange': Event;
  'contentsizecategorychange': Event;
  'localechange': Event;
  'protecteddataavailable': Event;
  'protecteddataunavailable': Event;
  'backgroundrefreshstatuschange': Event;
  'error': ErrorEvent;
  'unhandledrejection': PromiseRejectionEvent;
  'rejectionhandled': PromiseRejectionEvent;
}

interface OpenURLEventInit extends EventInit {
  /** Required. */
  url: string;
  /** Required. */
  scene: UIWindowScene;
  sourceApplication?: string | null;
}

/**
 * Another app or a link opened this app. Listen for `openurl` on application.
 *
 * Both sources produce it: custom schemes (`myapp://…`, declared in `urlSchemes` in
 * nacre.config.json) and universal links (`https://…`, which require associated domains). If the
 * app was not running when it was opened, the event is dispatched after that scene's
 * sceneconnect.
 */
declare class OpenURLEvent extends Event {
  constructor(type: string, options: OpenURLEventInit);
  /** The full address the system gave, unchanged. Use `new URL(e.url)` to take it apart. */
  readonly url: string;
  /** The scene the system handed this address to. */
  readonly scene: UIWindowScene;
  /**
   * The bundle ID of the source app. null when the system does not provide it: universal links
   * never have it, and custom schemes have it only when the system is willing to reveal the
   * source.
   */
  readonly sourceApplication: string | null;
}

/**
 * The app instance. There is only one, the global `application`.
 *
 * Not called window: UIWindow is a different, real thing in iOS, and the names would collide.
 */
declare class Application extends EventTarget {
  /** The entire contents of Info.plist. */
  readonly info: Readonly<Record<string, unknown>>;
  readonly bundleIdentifier: string;
  /** CFBundleShortVersionString */
  readonly version: string;
  /** CFBundleVersion */
  readonly build: string;
  readonly state: ApplicationState;
  readonly protectedDataAvailable: boolean;
  /**
   * Whether multiple scenes are actually possible = declared in Info.plist AND allowed by the
   * current environment. The declared value itself is in info.UIApplicationSceneManifest.
   */
  readonly supportsMultipleScenes: boolean;
  readonly layoutDirection: LayoutDirection;
  /** The raw UIContentSizeCategory value, e.g. 'UICTContentSizeCategoryL'. */
  readonly contentSizeCategory: string;
  readonly backgroundRefreshStatus: BackgroundRefreshStatus;
  readonly prefersReducedResourceUsage: boolean;
  /** Write true to prevent auto-lock. */
  idleTimerDisabled: boolean;
  /** The currently connected scenes. The system's internal windows are not included. */
  readonly scenes: readonly UIWindowScene[];
  /** Local storage. It is the standard instance of NSUserDefaults. */
  readonly storage: NSUserDefaults;
  /**
   * File reading and writing. Everything is a Promise: JS is on the main thread, and synchronous
   * reads would block the UI.
   */
  readonly fileSystem: FileSystem;
  // keychain is not here: it goes with the Keychain capability, is declared in
  // ios/keychain.d.ts, and is added to this class by declaration merging.
  // nativeModules is not here either: the native modules part attaches it to the prototype; it
  // is declared in the "Native modules" section above and added by declaration merging.
  /**
   * Fulfills with false if no app can handle this URL. Does not throw.
   *
   * ObjC's openURL:options:completionHandler: also takes options (such as
   * UIApplicationOpenURLOptionUniversalLinksOnly), which are not bound yet, so they are not
   * declared here either: the type definitions must not promise what the implementation lacks.
   */
  openURL(url: string): Promise<boolean>;

  addEventListener<K extends keyof ApplicationEventMap>(
    type: K,
    callback: ((event: ApplicationEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /** Custom events: `dispatchEvent` is public API, so JS can dispatch its own events. */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ApplicationEventMap>(
    type: K,
    callback: ((event: ApplicationEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

/** The singleton app instance. */
declare const application: Application;
