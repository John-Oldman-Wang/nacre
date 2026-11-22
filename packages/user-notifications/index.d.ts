// Type definitions for @nacrejs/user-notifications.
//
// Notifications are a capability package: **without this package installed, these types do not
// exist**, and neither do the UNUserNotificationCenter classes on the global object. They are
// absent in the editor and tsc reports them if you write them, which matches what the runtime
// actually has.
//
// To use it, add one line at the top of your entry file:
//
//     /// <reference types="@nacrejs/user-notifications" />
//
// NSObject, Event and EventListener used here are global types declared by @nacrejs/types.
// **This file does not reference that package itself**: an entry file that uses Nacre already
// references @nacrejs/types, and if this file had its own triple-slash reference, TypeScript could
// not find it when the package is linked in via file: or a workspace (tested: TS2688). The
// relationship between the two packages is stated in peerDependencies.

// Notifications: post local notifications, and the events for a notification received while the
// app is in the foreground and for the user tapping a notification.
//
// Not done: registering with Apple for remote push and the device token, custom buttons and
// categories on notifications, attachments, location triggers, custom sounds. The classes have no
// such members.

/**
 * What to ask for when requesting authorization.
 *
 * - `'alert'` — show notifications (banners, Lock Screen, Notification Center)
 * - `'sound'` — play sounds
 * - `'badge'` — change the number on the app icon
 * - `'carPlay'` — show in CarPlay
 * - `'provisional'` — provisional authorization: no prompt is shown and authorization is granted
 *   right away, but notifications go quietly into Notification Center, where the user decides
 *   whether to keep them
 * - `'criticalAlert'` — critical alerts (ignore silent mode and Do Not Disturb). Requires an
 *   entitlement Apple must approve separately; without it this option has no effect
 * - `'providesAppNotificationSettings'` — tells the system "this app has its own notification
 *   settings page", and the system adds a button to its notification settings. This package does
 *   not handle that button being tapped yet
 */
type UNAuthorizationOptions =
  | 'badge' | 'sound' | 'alert' | 'carPlay' | 'criticalAlert'
  | 'providesAppNotificationSettings' | 'provisional';

/**
 * How to present a notification received while the app is in the foreground.
 *
 * - `'banner'` — a banner slides down from the top of the screen
 * - `'list'` — stays in Notification Center (the list you see by pulling down from the top of
 *   the screen)
 * - `'sound'` — play the sound the notification carries
 * - `'badge'` — change the number on the icon to the one the notification carries
 */
type UNNotificationPresentationOptions = 'badge' | 'sound' | 'list' | 'banner';

/**
 * The user's decision on whether this app may post notifications.
 *
 * - `'notDetermined'` — the user has not been asked yet
 * - `'denied'` — the user refused
 * - `'authorized'` — the user agreed
 * - `'provisional'` — provisional authorization: notifications go quietly into Notification Center
 * - `'ephemeral'` — time-limited authorization granted only to App Clips
 */
type UNAuthorizationStatus =
  | 'notDetermined' | 'denied' | 'authorized' | 'provisional' | 'ephemeral';

/**
 * The current state of one item in the notification settings.
 *
 * - `'notSupported'` — this app does not have this item (never requested, or the device does not
 *   support it)
 * - `'disabled'` — off
 * - `'enabled'` — on
 */
type UNNotificationSetting = 'notSupported' | 'disabled' | 'enabled';

/**
 * How notifications appear while the phone is unlocked.
 *
 * - `'none'` — they do not appear
 * - `'banner'` — a banner that goes away by itself after a few seconds
 * - `'alert'` — stays on screen until the user deals with it
 */
type UNAlertStyle = 'none' | 'banner' | 'alert';

/**
 * When the preview of a notification's content is shown.
 *
 * - `'always'` — always shown
 * - `'whenAuthenticated'` — shown only after the phone is unlocked
 * - `'never'` — never shown; only the word "Notification" is shown
 */
type UNShowPreviewsSetting = 'always' | 'whenAuthenticated' | 'never';

/** The two events of the notification center. */
type UNUserNotificationCenterEventType =
  | 'notification' | 'notificationclick';

/**
 * This app's notification settings at a given moment.
 *
 * Only `getNotificationSettings()` provides it; it cannot be created with `new`. Its fields are
 * read-only. It is a snapshot: if the user later changes the system settings, this object does not
 * change; get it again.
 */
declare class UNNotificationSettings {
  private constructor();
  /** Whether the user allows this app to post notifications. */
  readonly authorizationStatus: UNAuthorizationStatus;
  /** Sounds. */
  readonly soundSetting: UNNotificationSetting;
  /** The number on the icon. */
  readonly badgeSetting: UNNotificationSetting;
  /**
   * Showing notifications (the master switch for banners, Lock Screen and Notification Center
   * together).
   */
  readonly alertSetting: UNNotificationSetting;
  /** Going into Notification Center. */
  readonly notificationCenterSetting: UNNotificationSetting;
  /** Showing on the Lock Screen. */
  readonly lockScreenSetting: UNNotificationSetting;
  /** Showing in CarPlay. */
  readonly carPlaySetting: UNNotificationSetting;
  /** Critical alerts. */
  readonly criticalAlertSetting: UNNotificationSetting;
  /** Read aloud by Siri. */
  readonly announcementSetting: UNNotificationSetting;
  /** Time-sensitive notifications (can break through Focus). */
  readonly timeSensitiveSetting: UNNotificationSetting;
  /**
   * Scheduled summary (the system collects notifications and delivers them together at set times).
   */
  readonly scheduledDeliverySetting: UNNotificationSetting;
  /** Breaking through Focus as a "direct message". */
  readonly directMessagesSetting: UNNotificationSetting;
  /** How notifications appear while the phone is unlocked. */
  readonly alertStyle: UNAlertStyle;
  /** When the content preview is shown. */
  readonly showPreviewsSetting: UNShowPreviewsSetting;
  /** Whether the app included `'providesAppNotificationSettings'` when requesting authorization. */
  readonly providesAppNotificationSettings: boolean;
}

/**
 * The sound played when a notification arrives.
 *
 * For now there is only the system default: `UNNotificationSound.defaultSound`. For no sound, leave
 * the content's `sound` as `null`.
 */
declare class UNNotificationSound {
  private constructor();
  /**
   * Types only: keeps other values (strings, plain objects) from being assigned where a sound is
   * expected. The runtime has no such field.
   */
  private readonly soundBrand: never;
  /** The system's default notification sound. Every read returns the same object. */
  static readonly defaultSound: UNNotificationSound;
}

/**
 * Data carried by a notification: keys are strings; values are strings, numbers, booleans, arrays
 * or objects of this kind. Objects read back are frozen and cannot be changed.
 */
type UNNotificationUserInfo = { readonly [key: string]: unknown };

/**
 * What a notification shows.
 *
 * The fields of this class are read-only: it is read from a request or from a delivered
 * notification. To write content yourself, use {@link UNMutableNotificationContent}.
 */
declare class UNNotificationContent {
  protected constructor();
  /** The title, the bold line. An empty string if there is none. */
  readonly title: string;
  /** The subtitle, the line below the title. An empty string if there is none. */
  readonly subtitle: string;
  /** The body. An empty string if there is none. */
  readonly body: string;
  /**
   * What to set the number on the app icon to when the notification arrives. `0` removes the
   * number; `null` leaves it alone.
   */
  readonly badge: number | null;
  /** The sound played when the notification arrives. `null` means silent. */
  readonly sound: UNNotificationSound | null;
  /**
   * Identifier used for grouping: Notification Center stacks notifications with the same
   * identifier. An empty string means unspecified, and the system groups by app.
   */
  readonly threadIdentifier: string;
  /**
   * Data that travels with the notification; the user does not see it. When the notification is
   * tapped, you get it back unchanged from the event. For a remote push notification, this is the
   * entire push payload.
   */
  readonly userInfo: UNNotificationUserInfo;
}

/**
 * Write the content of a notification yourself.
 *
 * ```js
 * const content = new UNMutableNotificationContent();
 * content.title = 'Order shipped';
 * content.body = 'Arriving tomorrow';
 * content.sound = UNNotificationSound.defaultSound;
 * content.userInfo = { orderId: 'A1024' };
 * ```
 */
declare class UNMutableNotificationContent extends UNNotificationContent {
  constructor();
  title: string;
  subtitle: string;
  body: string;
  /** An integer, not negative. A fractional value is truncated toward zero. */
  badge: number | null;
  /** Only `UNNotificationSound.defaultSound` or `null` can be written. */
  sound: UNNotificationSound | null;
  threadIdentifier: string;
  /**
   * A copy is stored, so later changes to the original object do not affect the notification.
   * Values can only be strings, finite numbers, booleans, arrays and plain objects; `null`, `NaN`,
   * functions, `Date` and the like inside it throw a `TypeError`. Writing `null` is the same as
   * writing `{}`.
   */
  userInfo: UNNotificationUserInfo;
}

/**
 * The components of a date. Write only the ones to match; those not written take no part in the
 * match: `{ hour: 8, minute: 30 }` is the next occurrence of "8:30 on any day".
 *
 * Values are integers. Writing `null` or `undefined` is the same as not writing that component.
 * The calendar and time zone currently set on the user's phone are used.
 */
interface UNDateComponents {
  /** Era. In the Gregorian calendar, AD is 1. */
  readonly era?: number;
  /** Year. */
  readonly year?: number;
  /** Month, 1 to 12. */
  readonly month?: number;
  /** Day, 1 to 31. */
  readonly day?: number;
  /** Hour, 0 to 23. */
  readonly hour?: number;
  /** Minute, 0 to 59. */
  readonly minute?: number;
  /** Second, 0 to 59. */
  readonly second?: number;
  /** Nanosecond. */
  readonly nanosecond?: number;
  /** Day of the week: 1 is Sunday, 2 is Monday, 7 is Saturday. */
  readonly weekday?: number;
  /**
   * Which occurrence of the weekday in the month: used with `weekday`, 2 is "the second Monday".
   */
  readonly weekdayOrdinal?: number;
  /** Quarter, 1 to 4. */
  readonly quarter?: number;
  /** Week of the month. */
  readonly weekOfMonth?: number;
  /** Week of the year. */
  readonly weekOfYear?: number;
  /** The week-based year, used with `weekOfYear`. */
  readonly yearForWeekOfYear?: number;
  /** Day of the year, 1 to 366. */
  readonly dayOfYear?: number;
}

/** Date components may contain `null` when written, which is the same as not writing them. */
type UNDateComponentsInit = { readonly [K in keyof UNDateComponents]?: number | null };

/**
 * When a notification is delivered. This is the common parent class of the three kinds of trigger
 * and cannot be created directly.
 */
declare class UNNotificationTrigger {
  protected constructor();
  /** Whether, after delivery, the timer restarts and it fires again. */
  readonly repeats: boolean;
}

/** Delivered after a number of seconds. */
declare class UNTimeIntervalNotificationTrigger extends UNNotificationTrigger {
  private constructor();
  /**
   * @param timeInterval seconds; must be greater than 0.
   * @param options `repeats`: restart the timer and fire again once it fires. A repeating interval
   *   must be at least 60 seconds. Without it, it does not repeat.
   */
  static triggerWithTimeInterval(
    timeInterval: number,
    options?: { repeats?: boolean },
  ): UNTimeIntervalNotificationTrigger;
  /** The interval, in seconds. */
  readonly timeInterval: number;
}

/** Delivered at the moment that matches these date components. */
declare class UNCalendarNotificationTrigger extends UNNotificationTrigger {
  private constructor();
  /**
   * @param dateComponents the components to match.
   * @param options `repeats`: deliver every time they match (`{ hour: 8 }` with `repeats` is 8:00
   *   every day). Without it, only the next match is delivered.
   */
  static triggerWithDateMatchingComponents(
    dateComponents: UNDateComponentsInit,
    options?: { repeats?: boolean },
  ): UNCalendarNotificationTrigger;
  /** The components to match, only those that were written. Frozen; cannot be changed. */
  readonly dateComponents: UNDateComponents;
}

/**
 * This notification was sent by Apple's push service (a remote push). It is only read from
 * notifications the system provides and cannot be created.
 */
declare class UNPushNotificationTrigger extends UNNotificationTrigger {
  private constructor();
}

/**
 * A notification to post: identifier, content, when to deliver it.
 *
 * ```js
 * const request = UNNotificationRequest.requestWithIdentifier('order-A1024', {
 *   content,
 *   trigger: UNTimeIntervalNotificationTrigger.triggerWithTimeInterval(5),
 * });
 * ```
 */
declare class UNNotificationRequest {
  private constructor();
  /**
   * @param identifier this notification's identifier. It is used later to withdraw it; posting
   *   another one with the same identifier replaces the original.
   * @param options `content` is required. If `trigger` is omitted or `null`, the notification is
   *   delivered immediately.
   */
  static requestWithIdentifier(
    identifier: string,
    options: {
      content: UNNotificationContent;
      trigger?: UNTimeIntervalNotificationTrigger | UNCalendarNotificationTrigger | null;
    },
  ): UNNotificationRequest;
  readonly identifier: string;
  /**
   * A copy of the content at the moment the request was created. Later changes to the original
   * content do not affect it.
   */
  readonly content: UNNotificationContent;
  /** `null` means delivered immediately. */
  readonly trigger: UNNotificationTrigger | null;
}

/** A notification that has been delivered. Only the system provides it. */
declare class UNNotification {
  private constructor();
  /** When it was delivered. Each read returns a new `Date`. */
  readonly date: Date;
  /**
   * The request it came from. Remote push notifications have one too, with `trigger` being a
   * `UNPushNotificationTrigger`.
   */
  readonly request: UNNotificationRequest;
}

/** What the user did with a notification. Only the system provides it. */
declare class UNNotificationResponse {
  private constructor();
  /** Which notification. */
  readonly notification: UNNotification;
  /**
   * The action the user took.
   *
   * - `'default'` — tapped the notification, and the app was opened
   * - `'dismiss'` — swiped the notification away. Only notifications with a category report this,
   *   and this package does not handle categories yet, so for now it is received only when other
   *   native code has registered a category
   * - any other string — the identifier of a custom button on the notification, passed through
   *   as-is
   */
  readonly actionIdentifier: 'default' | 'dismiss' | (string & {});
}

/**
 * Errors from notifications: what the Promise-returning methods of this class reject with.
 *
 * - `'NotAllowedError'` — the user has not allowed this app to post notifications. It is a
 *   `DOMException`; the system's original value is on `cause` (an `NSError` whose `domain` is
 *   `'UNErrorDomain'`)
 * - `'NSError'` — any other error from the system. It is an `NSError`; look at `code`
 */
type UNError =
  | (DOMException & { readonly name: 'NotAllowedError'; readonly cause?: NSError })
  | (NSError & { readonly name: 'NSError' });

/** The event object of `notification`. */
declare interface UNNotificationPresentEvent extends Event {
  /** The notification that just arrived. */
  readonly notification: UNNotification;
}

/** The event object of `notificationclick`. */
declare interface UNNotificationResponseEvent extends Event {
  readonly response: UNNotificationResponse;
}

/**
 * The entry point to notifications: ask the user for authorization, post local notifications, look
 * them up and withdraw them, receive notification events.
 *
 * There is only one for the whole app; get it from
 * `UNUserNotificationCenter.currentNotificationCenter()`.
 *
 * ```js
 * const center = UNUserNotificationCenter.currentNotificationCenter();
 * if (await center.requestAuthorizationWithOptions(['alert', 'sound', 'badge'])) {
 *   const content = new UNMutableNotificationContent();
 *   content.title = 'Time to drink water';
 *   await center.addNotificationRequest(UNNotificationRequest.requestWithIdentifier('water', {
 *     content,
 *     trigger: UNTimeIntervalNotificationTrigger.triggerWithTimeInterval(3600),
 *   }));
 * }
 * ```
 */
declare class UNUserNotificationCenter extends NSObject {
  private constructor();

  /** This app's notification center. Returns the same object every time. */
  static currentNotificationCenter(): UNUserNotificationCenter;

  /**
   * Ask the user whether this app may post notifications.
   *
   * On the first call the system shows a prompt, and the Promise fulfills once the user chooses:
   * `true` means agreed. Later calls do not show the prompt again and fulfill right away with the
   * current result; to change it, the user has to go to the system settings.
   *
   * @param options what to ask for, usually `['alert', 'sound', 'badge']`.
   */
  requestAuthorizationWithOptions(options: readonly UNAuthorizationOptions[]): Promise<boolean>;

  /** Read the current notification settings. Does not show a prompt. */
  getNotificationSettings(): Promise<UNNotificationSettings>;

  /**
   * Hand a notification to the system. A request with a trigger is delivered when it fires; one
   * without is delivered immediately. Delivery does not require the app to be running.
   *
   * If the identifier matches an existing one, that one is replaced. Rejects with `name`
   * `'NotAllowedError'` if the user has not allowed notifications.
   */
  addNotificationRequest(request: UNNotificationRequest): Promise<void>;

  /** Those handed to the system that have not been delivered yet. */
  getPendingNotificationRequests(): Promise<UNNotificationRequest[]>;
  /**
   * Withdraw ones not yet delivered. Identifiers that do not exist are not an error.
   *
   * The system withdraws them in the background and this method returns right away: a list
   * fetched immediately afterwards may still show them.
   */
  removePendingNotificationRequestsWithIdentifiers(identifiers: readonly string[]): void;
  /** Withdraw everything not yet delivered. */
  removeAllPendingNotificationRequests(): void;

  /** Those already delivered and still in Notification Center. */
  getDeliveredNotifications(): Promise<UNNotification[]>;
  /**
   * Remove delivered notifications from Notification Center. This too is done by the system in the
   * background.
   */
  removeDeliveredNotificationsWithIdentifiers(identifiers: readonly string[]): void;
  /** Remove all of this app's delivered notifications from Notification Center. */
  removeAllDeliveredNotifications(): void;

  /**
   * Set the number on the app icon to `count`. `0` removes the number.
   *
   * @param count an integer, not negative.
   */
  setBadgeCount(count: number): Promise<void>;

  /**
   * How to present a notification received while the app is in the foreground. Defaults to `[]`:
   * not shown; only the `notification` event fires.
   *
   * This is set in advance: when a notification arrives the system asks, and the runtime answers
   * with this value directly, without waiting for JS. To decide based on the current UI (no banner
   * while the chat page is open), change this property when the UI changes.
   */
  foregroundPresentationOptions: UNNotificationPresentationOptions[];

  addEventListener(
    type: 'notification',
    callback: EventListener<UNNotificationPresentEvent> | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(
    type: 'notificationclick',
    callback: EventListener<UNNotificationResponseEvent> | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * When the event name is a variable (one of the two), this overload applies and the event object
   * is typed as the widest, `Event`.
   */
  addEventListener(
    type: UNUserNotificationCenterEventType,
    callback: EventListener | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener(
    type: 'notification',
    callback: EventListener<UNNotificationPresentEvent> | null,
  ): void;
  removeEventListener(
    type: 'notificationclick',
    callback: EventListener<UNNotificationResponseEvent> | null,
  ): void;
  removeEventListener(type: UNUserNotificationCenterEventType, callback: EventListener | null): void;
}
