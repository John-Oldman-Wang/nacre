// @nacrejs/push: remote notifications. application.remoteNotifications exists only when this
// package is installed.

/** The event object for each event name on remote notifications. */
interface RemoteNotificationsEventMap {
  /**
   * The token changed (including the first time one is obtained). Read `token` for the new one.
   * Dispatched on the next turn, not cancelable.
   */
  'tokenchange': Event;
  /** A silent push arrived. */
  'push': PushEvent;
}

/**
 * Remote notifications. Cannot be created with `new`; get it from
 * `application.remoteNotifications`, which is the same object every time.
 *
 * Visible pushes (banners, sounds) arriving and being tapped are dispatched by the notification
 * center in `@nacrejs/user-notifications`, the same path as local notifications. This object
 * handles registration and silent pushes.
 */
declare class RemoteNotifications extends EventTarget {
  private constructor();
  /**
   * Registers with Apple for push and resolves to the device token: a lowercase hexadecimal
   * string. Hand it to your server, which uses it to send pushes to this device. Rejects when the
   * system refuses (for example, the signature lacks the push entitlement); the error message is
   * the reason the system gave. Several calls waiting at the same time get the same result.
   */
  register(): Promise<string>;
  /**
   * Unregisters. This device then receives no remote notifications for this app until it registers
   * again.
   */
  unregister(): void;
  /** Whether this device is currently registered for push. */
  readonly isRegistered: boolean;
  /** The most recent token obtained since this launch. `null` if none has been obtained yet. */
  readonly token: string | null;

  addEventListener<K extends keyof RemoteNotificationsEventMap>(
    type: K,
    callback: ((event: RemoteNotificationsEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are treated as custom events: `dispatchEvent` is a public API, so JS can dispatch
   * its own events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof RemoteNotificationsEventMap>(
    type: K,
    callback: ((event: RemoteNotificationsEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

/**
 * A silent push arrived: the push carries `"content-available": 1` and the system wakes the app
 * in the background. Not cancelable.
 *
 * Call `waitUntil(promise)` in the listener and the system waits for that work to finish before
 * putting the app back to sleep (about 30 seconds, decided by the system). If all of them
 * resolve, the system is told "new data"; if any rejects, "failed"; if none was called, "no new
 * data".
 */
declare class PushEvent extends Event {
  /**
   * Can be created like the Web's `PushEvent`, for example to dispatch a push event for testing.
   */
  constructor(type: string, init?: { data?: { [key: string]: any } });
  /** The push payload: the whole JSON sent by the server, including `aps`. */
  readonly data: { [key: string]: any };
  /**
   * Makes the system wait for this work to finish. Only callable synchronously inside the
   * listener; calling it after dispatch throws `InvalidStateError`. A value that is not a Promise
   * is treated as already resolved.
   */
  waitUntil(promise: PromiseLike<unknown>): void;
}

interface Application {
  /** Remote notifications. Only available when `@nacrejs/push` is installed. */
  readonly remoteNotifications: RemoteNotifications;
}
