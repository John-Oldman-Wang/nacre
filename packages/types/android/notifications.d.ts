// Local notifications: application.notificationManager (NotificationManager), the
// NotificationChannel and ANotification values, and the notificationclick / notificationclose
// events on application.
//
// From Android 13 posting needs the runtime permission android.permission.POST_NOTIFICATIONS:
// declare it in "permissions" in nacre.config.json and ask with activity.requestPermissions().
// Without the grant, notify() does nothing, as in Java; read areNotificationsEnabled first.
//
// ```js
// const manager = application.notificationManager;
// manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: 'Orders', importance: 'default' }));
// manager.notify(1, new ANotification({ channelId: 'orders', contentTitle: 'Shipped', data: { order: 42 } }));
// application.addEventListener('notificationclick', (e) => console.log(e.data.order));
// ```

/** How much a channel's notifications interrupt, Java's `IMPORTANCE_…` in lower case. */
type NotificationImportance = 'none' | 'min' | 'low' | 'default' | 'high';

/** How much shows on the lock screen: everything, only the `publicVersion`, or nothing. */
type NotificationVisibility = 'public' | 'private' | 'secret';

interface NotificationChannelInit {
  /** Required, not empty. */
  id: string;
  /** What the user sees in Settings. Required, not empty. */
  name: string;
  /** Required. */
  importance: NotificationImportance;
  /** Defaults to `null`. */
  description?: string | null;
  /** Whether the launcher may show a dot on the App's icon. Defaults to `true`. */
  showBadge?: boolean;
  /** The notification light's color, a color string; `null` (the default) is no light. */
  lightColor?: string | null;
  /**
   * Milliseconds, off and on in turn. `null` (the default) is no vibration, `[]` the system's
   * pattern. Negative is a `RangeError`.
   */
  vibrationPattern?: Iterable<number> | null;
  /**
   * The sound's address; `null` is silent. Defaults to the system's notification sound,
   * `'content://settings/system/notification_sound'`.
   */
  sound?: string | null;
}

/**
 * A notification channel: the group of notifications the user turns on and off in Settings. Frozen;
 * reads back what was written. Once a channel is created, the user owns its settings: creating it
 * again only changes its name and description.
 */
declare class NotificationChannel {
  constructor(init: NotificationChannelInit);
  readonly id: string;
  readonly name: string;
  readonly importance: NotificationImportance;
  readonly description: string | null;
  readonly showBadge: boolean;
  readonly lightColor: string | null;
  /** Frozen. */
  readonly vibrationPattern: readonly number[] | null;
  /**
   * How much shows on the lock screen, as the user set it in the system settings; `null` leaves it
   * to each notification. Only the system sets it: a channel the App builds reads `null`.
   */
  readonly lockscreenVisibility: NotificationVisibility | null;
  /**
   * Whether it may still alert in Do Not Disturb, as the user set it. Only the system sets it: a
   * channel the App builds reads `false`.
   */
  readonly bypassDnd: boolean;
  readonly sound: string | null;
}

/** A notification's expanded look. */
type ANotificationStyle =
  | { type: 'bigText'; bigText: string; bigContentTitle?: string | null; summaryText?: string | null }
  | { type: 'bigPicture'; bigPicture: Bitmap; bigContentTitle?: string | null; summaryText?: string | null }
  | { type: 'inbox'; lines: Iterable<string>; bigContentTitle?: string | null; summaryText?: string | null };

/** The same, read back: frozen, `inbox` lines as a frozen array. */
type ANotificationStyleValue =
  | { readonly type: 'bigText'; readonly bigText: string; readonly bigContentTitle: string | null; readonly summaryText: string | null }
  | { readonly type: 'bigPicture'; readonly bigPicture: Bitmap; readonly bigContentTitle: string | null; readonly summaryText: string | null }
  | { readonly type: 'inbox'; readonly lines: readonly string[]; readonly bigContentTitle: string | null; readonly summaryText: string | null };

interface ANotificationOptions {
  /** The channel it goes to. Required, not empty. */
  channelId: string;
  contentTitle?: string | null;
  contentText?: string | null;
  /** A small line beside the App's name. */
  subText?: string | null;
  /** The status bar icon; only its alpha is used. `null` (the default) is the App's icon. */
  smallIcon?: Bitmap | null;
  largeIcon?: Bitmap | null;
  /** Remove it when tapped. Defaults to `false`. */
  autoCancel?: boolean;
  /** The user cannot swipe it away. Defaults to `false`. */
  ongoing?: boolean;
  /** Replacing it does not alert again. Defaults to `false`. */
  onlyAlertOnce?: boolean;
  /** Milliseconds since 1970; `null` (the default) is when it is posted. The system also sorts by it. */
  when?: number | null;
  /** Show the time `when` on the notification. Defaults to `false`. */
  showWhen?: boolean;
  /** Java's category string (`'msg'`, `'email'`, `'alarm'`…). */
  category?: string | null;
  /** The accent color, a color string. */
  color?: string | null;
  /** A count, for the launcher's badge. Defaults to 0. */
  number?: number;
  /** Defaults to `'private'`. */
  visibility?: NotificationVisibility;
  /** What the lock screen shows when `visibility` is `'private'`. */
  publicVersion?: ANotification | null;
  /** Milliseconds after which it removes itself. At least 1. */
  timeoutAfter?: number | null;
  /** A progress bar. `max` at least 0, `progress` between 0 and `max` (RangeError otherwise). */
  progress?: { max: number; progress?: number; indeterminate?: boolean } | null;
  style?: ANotificationStyle | null;
  /** Up to 3 buttons (more is a `RangeError`); tapping one opens the App. `id` and `title` are required. */
  actions?: Iterable<{ id: string; title: string }>;
  /**
   * Data that comes back with `notificationclick` / `notificationclose`. Strings, numbers,
   * booleans, arrays and plain objects; anything else throws a `DataCloneError` `DOMException`.
   */
  data?: unknown;
}

/** A notification, Java's `Notification` (the Web's `Notification` has the name). Frozen. */
declare class ANotification {
  constructor(options: ANotificationOptions);
  readonly channelId: string;
  readonly contentTitle: string | null;
  readonly contentText: string | null;
  readonly subText: string | null;
  readonly smallIcon: Bitmap | null;
  readonly largeIcon: Bitmap | null;
  readonly autoCancel: boolean;
  readonly ongoing: boolean;
  readonly onlyAlertOnce: boolean;
  readonly when: number | null;
  readonly showWhen: boolean;
  readonly category: string | null;
  readonly color: string | null;
  readonly number: number;
  readonly visibility: NotificationVisibility;
  readonly publicVersion: ANotification | null;
  readonly timeoutAfter: number | null;
  /** Frozen. */
  readonly progress: { readonly max: number; readonly progress: number; readonly indeterminate: boolean } | null;
  readonly style: ANotificationStyleValue | null;
  /** Frozen. */
  readonly actions: readonly { readonly id: string; readonly title: string }[];
  /** A fresh copy on every read. */
  readonly data: unknown;
}

/** One of the App's notifications showing now. Frozen. */
interface ActiveNotification {
  readonly id: number;
  readonly tag: string | null;
  readonly channelId: string;
  /** When it was posted, in milliseconds since 1970. */
  readonly postTime: number;
  readonly data: unknown;
}

interface ChannelBlockChangeEventInit extends EventInit {
  /** Required. */
  channelId: string;
  isBlocked?: boolean;
}

/** The user turned a channel off or on in Settings. */
declare class ChannelBlockChangeEvent extends Event {
  /** `init.channelId` is required, otherwise `TypeError`. */
  constructor(type: string, init: ChannelBlockChangeEventInit);
  readonly channelId: string;
  readonly isBlocked: boolean;
}

/** The event object for each event name on the notification manager. */
interface NotificationManagerEventMap {
  /** The user turned the App's notifications off or on. Dispatched on the next turn. */
  'notificationsenabledchange': Event;
  /** The user turned a channel off or on. Dispatched on the next turn. */
  'channelblockchange': ChannelBlockChangeEvent;
}

/** The system's notifications for this App. There is one; use `application.notificationManager`. */
declare class NotificationManager extends EventTarget {
  /** Only the runtime provides it; use `application.notificationManager`. */
  private constructor();
  /** Whether the user lets the App show notifications. Asks the system on every read. */
  readonly areNotificationsEnabled: boolean;
  /** Creates the channel, or changes its name and description when it exists. Not a `NotificationChannel` is a `TypeError`. */
  createNotificationChannel(channel: NotificationChannel): void;
  /** The channel as the system has it now (with the user's changes), or `null`. */
  getNotificationChannel(id: string): NotificationChannel | null;
  /** The App's channels. Frozen. */
  readonly notificationChannels: readonly NotificationChannel[];
  deleteNotificationChannel(id: string): void;
  /**
   * Shows the notification, replacing the one with the same `id` and `tag`. `id` is a 32-bit
   * integer (`RangeError` otherwise). Throws a `TypeError` when the manifest does not declare
   * `POST_NOTIFICATIONS` (Android 13 and later), a `NotFoundError` `DOMException` (without a `cause`)
   * when its channel has not been created.
   */
  notify(id: number, notification: ANotification, options?: { tag?: string | null }): void;
  /** Removes the notification with this `id` and `tag`. */
  cancel(id: number, options?: { tag?: string | null }): void;
  /** Removes all the App's notifications. */
  cancelAll(): void;
  /** The App's notifications showing now. Frozen. */
  readonly activeNotifications: readonly ActiveNotification[];

  addEventListener<K extends keyof NotificationManagerEventMap>(
    type: K,
    callback: ((event: NotificationManagerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /** Custom events: names the runtime does not know are JS's own events, dispatched with `dispatchEvent`. */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof NotificationManagerEventMap>(
    type: K,
    callback: ((event: NotificationManagerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface NotificationEventInit extends EventInit {
  /** Required. */
  id: number;
  tag?: string | null;
  action?: string;
  data?: unknown;
  activity?: Activity | null;
}

/** The user tapped or swiped away one of the App's notifications. */
declare class NotificationEvent extends Event {
  /** `init.id` is required, otherwise `TypeError`. */
  constructor(type: string, init: NotificationEventInit);
  readonly id: number;
  /** Defaults to `null`. */
  readonly tag: string | null;
  /** The `id` of the button tapped; `''` for the notification itself. */
  readonly action: string;
  /** The notification's `data`. Defaults to `null`. */
  readonly data: unknown;
  /** The activity the tap opened; `null` for `notificationclose`. */
  readonly activity: Activity | null;
}

interface ApplicationEventMap {
  /**
   * A notification, or one of its buttons, was tapped and opened the App. Dispatched on the next
   * turn after the activity is created, so a listener added in `activitycreate` gets it.
   */
  'notificationclick': NotificationEvent;
  /** The user swiped a notification away. Only while the App's process is running. */
  'notificationclose': NotificationEvent;
}

interface Application {
  /** The App's notifications. The same object on each read. */
  readonly notificationManager: NotificationManager;
}
