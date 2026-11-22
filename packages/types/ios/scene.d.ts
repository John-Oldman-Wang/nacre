// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Scenes: one UI instance of the app, and the entry point where JS builds its interface.

// ---------------------------------------------------------------------------
// Scenes
// ---------------------------------------------------------------------------

declare class UIScene extends UIResponder {
  /**
   * protected rather than private: it cannot be constructed directly, but subclasses are not
   * blocked.
   */
  protected constructor();
}

/**
 * The scene's persistent identity. The system destroys and recreates scene objects; the session
 * lives longer.
 */
declare class UISceneSession extends NSObject {
  private constructor();
  /** The raw ObjC constant value, such as 'UIWindowSceneSessionRoleApplication'. */
  readonly role: string;
  readonly persistentIdentifier: string;
  /** Custom data, which the system persists for you. */
  userInfo: Record<string, unknown> | null;
}

/** The events that can be listened for on a scene. */
type UISceneEventType = 'active' | 'inactive' | 'foreground' | 'background';

/**
 * The event object for each event name on a scene. The rotation event `geometrychange` is merged
 * in from page-overrides.d.ts.
 */
interface UIWindowSceneEventMap {
  'active': Event;
  'inactive': Event;
  'foreground': Event;
  'background': Event;
  /** The trait collection of the whole scene changed. */
  'traitchange': UITraitChangeEvent;
}

declare class UIWindowScene extends UIScene {
  private constructor();
  /**
   * The trait collection of the whole scene. To find out whether the system is currently in dark
   * or light mode, read it here.
   * When it changes, a `traitchange` event is dispatched with a `UITraitChangeEvent` event object.
   */
  readonly traitCollection: UITraitCollection;
  /**
   * This scene's own foreground/background state; not the same thing as application.state (the
   * aggregate of all scenes).
   */
  readonly activationState: UISceneActivationState;
  readonly session: UISceneSession;
  readonly isFullScreen: boolean;
  /** The title shown on the card in the app switcher. */
  title: string | null;
  subtitle: string;
  /**
   * Opens a URL at the scene level. application.openURL is the app-level one; both exist. options
   * are not bound here either.
   */
  openURL(url: string): Promise<boolean>;

  addEventListener<K extends keyof UIWindowSceneEventMap>(
    type: K,
    callback: ((event: UIWindowSceneEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are treated as custom events: `dispatchEvent` is a public API, so JS can dispatch
   * its own events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof UIWindowSceneEventMap>(
    type: K,
    callback: ((event: UIWindowSceneEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}
