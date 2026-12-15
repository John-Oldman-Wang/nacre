// Type definitions for @nacrejs/android-push.
//
// An entry file using Nacre already references @nacrejs/types/android.

/** The name the native half registers; `application.nativeModules.get(moduleName)` returns it. */
export declare const moduleName: 'android-push';

/** Visual notification fields on a Firebase Cloud Messaging message, if present. */
export interface RemoteNotification {
  readonly title: string | null;
  readonly body: string | null;
  readonly channelId: string | null;
  readonly tag: string | null;
  readonly icon: string | null;
  readonly sound: string | null;
  readonly color: string | null;
  readonly clickAction: string | null;
  readonly imageUrl: string | null;
}

/** A message delivered to `FirebaseMessagingService.onMessageReceived`. */
export interface RemoteMessage {
  readonly messageId: string | null;
  readonly from: string | null;
  readonly to: string | null;
  readonly collapseKey: string | null;
  readonly messageType: string | null;
  readonly sentTime: number;
  readonly ttl: number;
  readonly priority: 'normal' | 'high' | 'unknown';
  readonly originalPriority: 'normal' | 'high' | 'unknown';
  readonly data: Readonly<Record<string, string>>;
  readonly notification: RemoteNotification | null;
}

/** Notification payload delivered when tapping a system-tray FCM notification opens the app. */
export interface PushNotificationTap {
  readonly messageId: string | null;
  readonly from: string | null;
  readonly collapseKey: string | null;
  readonly sentTime: number | null;
  readonly ttl: number | null;
  readonly data: Readonly<Record<string, string>>;
}

/**
 * Initialize Firebase from `assets/google-services.json` if needed and return the current FCM
 * registration token.
 */
export declare function getToken(): Promise<string>;

/** Delete the current FCM registration token. */
export declare function deleteToken(): Promise<void>;

/** Whether Firebase Messaging auto-initialization is currently enabled. */
export declare function getAutoInitEnabled(): boolean;

/** Enable or disable Firebase Messaging auto-initialization. */
export declare function setAutoInitEnabled(enabled: boolean): void;

/** Subscribe the app instance to an FCM topic (`[a-zA-Z0-9-_.~%]{1,900}`). */
export declare function subscribeToTopic(topic: string): Promise<void>;

/** Unsubscribe the app instance from an FCM topic (`[a-zA-Z0-9-_.~%]{1,900}`). */
export declare function unsubscribeFromTopic(topic: string): Promise<void>;

/**
 * Return and consume the FCM notification payload that cold-started the app, or `null` if the
 * app was not launched from an FCM system notification or it was already read.
 */
export declare function getInitialNotification(): PushNotificationTap | null;

/** Listen for new or rotated FCM registration tokens. Returns an unsubscribe function. */
export declare function onToken(listener: (token: string) => void): () => void;

/** Listen for incoming FCM messages delivered while the process runs. Returns an unsubscribe function. */
export declare function onMessage(listener: (message: RemoteMessage) => void): () => void;

/**
 * Listen for taps on system-tray FCM notifications while an activity is alive (`onNewIntent`).
 * Returns an unsubscribe function.
 */
export declare function onNotificationOpen(listener: (tap: PushNotificationTap) => void): () => void;
