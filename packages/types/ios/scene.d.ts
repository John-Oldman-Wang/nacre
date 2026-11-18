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
 * Known event names get completion, and custom ones are accepted too: dispatchEvent is public API,
 * so JS can dispatch its own events. `string & {}` is the usual idiom that keeps the editor
 * suggesting the known values.
 */
type SceneEventName = UISceneEventType | (string & {});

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

  addEventListener(
    type: SceneEventName,
    callback: EventListener | null,
    options?: AddEventListenerOptions,
  ): void;
}
