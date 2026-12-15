// Firebase Cloud Messaging remote push notifications: @nacrejs/android-push.
//
// - Requires assets/google-services.json (kept untracked locally for live FCM acceptance checks)
//   matching the app's applicationId for live getToken / deleteToken / subscribeToTopic /
//   unsubscribeFromTopic calls.
// - Live cloud message / notification-tray tap delivery from Firebase Console is external to an
//   unattended run, so onToken / onMessage / onNotificationOpen / getInitialNotification check
//   listener registration, validation, event descriptors and normal-launch null semantics here,
//   while JSON parsing, intent extraction and pre-listener buffering are covered by Kotlin tests.
import {
  deleteToken,
  getAutoInitEnabled,
  getInitialNotification,
  getToken,
  moduleName,
  onMessage,
  onNotificationOpen,
  onToken,
  setAutoInitEnabled,
  subscribeToTopic,
  unsubscribeFromTopic,
} from '@nacrejs/android-push';

/** @param {() => unknown} fn */
const thrown = (fn) => {
  try { fn(); } catch (err) { return err instanceof Error ? err.name : typeof err; }
  return 'none';
};

/** @param {() => Promise<unknown>} fn */
const rejected = async (fn) => {
  let promise;
  try {
    promise = fn();
  } catch (err) {
    return 'threw:' + (err instanceof Error ? err.name : typeof err);
  }
  try {
    await promise;
    return 'none';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
};

/** @param {import('../main.js').StepContext} ctx */
export async function stepAndroidPush(ctx) {
  const { assert } = ctx;

  // ---- Module registration & non-goals ----
  assert('push: moduleName 是 android-push', moduleName, 'android-push');
  assert('push: nativeModules 已注册 android-push',
    application.nativeModules.names.includes('android-push'), true);
  assert('push: 不把 iOS 的 remoteNotifications 挂到 application 上',
    'remoteNotifications' in application, false);

  const mod = application.nativeModules.get('android-push');
  assert('push: mod 为 NativeModule 实例', mod instanceof NativeModule, true);
  assert('push: methods.sync 对得上',
    mod.methods.sync.join(','),
    'getAutoInitEnabled,getInitialNotification,setAutoInitEnabled');
  assert('push: methods.async 对得上',
    mod.methods.async.join(','),
    'deleteToken,getToken,subscribeToTopic,unsubscribeFromTopic');
  assert('push: events 对得上',
    mod.events.join(','),
    'message,notificationopen,token');

  // ---- Input validation & error types ----
  // @ts-expect-error deliberate bad argument: boolean required
  assert('push: setAutoInitEnabled(string) 抛 TypeError', thrown(() => setAutoInitEnabled('true')), 'TypeError');
  // @ts-expect-error deliberate bad argument: boolean required
  assert('push: setAutoInitEnabled(number) 抛 TypeError', thrown(() => setAutoInitEnabled(1)), 'TypeError');
  // @ts-expect-error deliberate bad argument: missing argument
  assert('push: setAutoInitEnabled() 抛 TypeError', thrown(() => setAutoInitEnabled()), 'TypeError');

  // @ts-expect-error deliberate bad argument: string required
  assert('push: subscribeToTopic(number) 拒为 TypeError', await rejected(() => subscribeToTopic(123)), 'TypeError');
  // @ts-expect-error deliberate bad argument: string required
  assert('push: subscribeToTopic(null) 拒为 TypeError', await rejected(() => subscribeToTopic(null)), 'TypeError');
  assert('push: subscribeToTopic("") 拒为 RangeError', await rejected(() => subscribeToTopic('')), 'RangeError');
  assert('push: subscribeToTopic("bad topic") 拒为 RangeError', await rejected(() => subscribeToTopic('bad topic')), 'RangeError');
  assert('push: subscribeToTopic("foo/bar") 拒为 RangeError', await rejected(() => subscribeToTopic('foo/bar')), 'RangeError');

  // @ts-expect-error deliberate bad argument: string required
  assert('push: unsubscribeFromTopic(number) 拒为 TypeError', await rejected(() => unsubscribeFromTopic(123)), 'TypeError');
  assert('push: unsubscribeFromTopic("") 拒为 RangeError', await rejected(() => unsubscribeFromTopic('')), 'RangeError');
  assert('push: unsubscribeFromTopic("bad topic") 拒为 RangeError', await rejected(() => unsubscribeFromTopic('bad topic')), 'RangeError');

  // @ts-expect-error deliberate bad argument: listener must be function
  assert('push: onToken(null) 抛 TypeError', thrown(() => onToken(null)), 'TypeError');
  // @ts-expect-error deliberate bad argument: listener must be function
  assert('push: onToken(123) 抛 TypeError', thrown(() => onToken(123)), 'TypeError');
  // @ts-expect-error deliberate bad argument: listener must be function
  assert('push: onMessage(null) 抛 TypeError', thrown(() => onMessage(null)), 'TypeError');
  // @ts-expect-error deliberate bad argument: listener must be function
  assert('push: onNotificationOpen(null) 抛 TypeError', thrown(() => onNotificationOpen(null)), 'TypeError');

  // ---- Auto-init & initial notification ----
  assert('push: 默认 autoInitEnabled 为 false', getAutoInitEnabled(), false);
  assert('push: setAutoInitEnabled(true) 返回 undefined', setAutoInitEnabled(true), undefined);
  assert('push: setAutoInitEnabled(true) 后读回 true', getAutoInitEnabled(), true);
  assert('push: setAutoInitEnabled(false) 恢复为 false', (setAutoInitEnabled(false), getAutoInitEnabled()), false);

  assert('push: 正常启动 getInitialNotification() 返回 null', getInitialNotification(), null);
  assert('push: 再次调用 getInitialNotification() 仍为 null', getInitialNotification(), null);

  // ---- Listener lifecycle ----
  const offToken = onToken(() => {});
  const offMessage = onMessage(() => {});
  const offOpen = onNotificationOpen(() => {});
  assert('push: onToken 返回取消函数', typeof offToken, 'function');
  assert('push: onMessage 返回取消函数', typeof offMessage, 'function');
  assert('push: onNotificationOpen 返回取消函数', typeof offOpen, 'function');
  assert('push: 取消订阅返回 undefined', offToken(), undefined);
  assert('push: 重复取消订阅不报错', thrown(() => { offToken(); offMessage(); offOpen(); offOpen(); }), 'none');

  // ---- Live FCM token & topic operations ----
  const token = await getToken();
  assert('push: getToken() 解析为非空字符串', typeof token === 'string' && token.length > 20, true);
  assert('push: subscribeToTopic() 解析为 undefined', await subscribeToTopic('nacre-acceptance-test'), undefined);
  assert('push: unsubscribeFromTopic() 解析为 undefined', await unsubscribeFromTopic('nacre-acceptance-test'), undefined);
  assert('push: deleteToken() 解析为 undefined', await deleteToken(), undefined);
  const rotatedToken = await getToken();
  assert('push: deleteToken() 后再次 getToken() 仍返回有效 token',
    typeof rotatedToken === 'string' && rotatedToken.length > 20, true);
}
