// JS wrapper for @nacrejs/android-push, backed by the native module "android-push".

/** The name registered by the native PushModuleProvider. */
export const moduleName = 'android-push';

const TOPIC_RE = /^[a-zA-Z0-9-_.~%]{1,900}$/;

const native = () => application.nativeModules.get(moduleName);

/**
 * Validate an FCM topic name on the JS boundary so calls reject consistently without blocking on
 * the native bridge.
 * @param {string} method
 * @param {unknown} topic
 * @returns {Promise<void>}
 */
function callTopic(method, topic) {
  if (typeof topic !== 'string') return Promise.reject(new TypeError('topic must be a string'));
  if (!TOPIC_RE.test(topic)) {
    return Promise.reject(new RangeError('topic must match [a-zA-Z0-9-_.~%]{1,900}'));
  }
  return native().callAsync(method, topic).then(() => undefined);
}

/**
 * Subscribe to a native event on the push module and return an idempotent unsubscribe function.
 * @template T
 * @param {'token' | 'message' | 'notificationopen'} type
 * @param {(detail: T) => void} listener
 * @returns {() => void}
 */
function subscribe(type, listener) {
  if (typeof listener !== 'function') throw new TypeError('listener must be a function');
  const mod = native();
  const handler = (/** @type {CustomEvent<T>} */ event) => listener(event.detail);
  mod.addEventListener(type, handler);
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    mod.removeEventListener(type, handler);
  };
}

/** @returns {Promise<string>} */
export function getToken() {
  return /** @type {Promise<string>} */ (native().callAsync('getToken'));
}

/** @returns {Promise<void>} */
export function deleteToken() {
  return native().callAsync('deleteToken').then(() => undefined);
}

/** @returns {boolean} */
export function getAutoInitEnabled() {
  return /** @type {boolean} */ (native().call('getAutoInitEnabled'));
}

/** @param {boolean} enabled */
export function setAutoInitEnabled(enabled) {
  if (typeof enabled !== 'boolean') throw new TypeError('enabled must be a boolean');
  native().call('setAutoInitEnabled', enabled);
}

/**
 * @param {string} topic
 * @returns {Promise<void>}
 */
export function subscribeToTopic(topic) {
  return callTopic('subscribeToTopic', topic);
}

/**
 * @param {string} topic
 * @returns {Promise<void>}
 */
export function unsubscribeFromTopic(topic) {
  return callTopic('unsubscribeFromTopic', topic);
}

/** @returns {import('./index.d.ts').PushNotificationTap | null} */
export function getInitialNotification() {
  return /** @type {import('./index.d.ts').PushNotificationTap | null} */ (
    native().call('getInitialNotification')
  );
}

/**
 * @param {(token: string) => void} listener
 * @returns {() => void}
 */
export function onToken(listener) {
  return subscribe('token', listener);
}

/**
 * @param {(message: import('./index.d.ts').RemoteMessage) => void} listener
 * @returns {() => void}
 */
export function onMessage(listener) {
  return subscribe('message', listener);
}

/**
 * @param {(tap: import('./index.d.ts').PushNotificationTap) => void} listener
 * @returns {() => void}
 */
export function onNotificationOpen(listener) {
  return subscribe('notificationopen', listener);
}
