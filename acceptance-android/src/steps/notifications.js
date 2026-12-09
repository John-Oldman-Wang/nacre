// Local notifications: application.notificationManager (NotificationManager), NotificationChannel,
// ANotification (Java's Notification; the name is taken by the Web's Notification) and the
// notificationclick / notificationclose events on application.
//
// - Channels and notifications are frozen values built with new; every member reads back what was
//   written. A channel created again with the same id only changes its name and description (the
//   rest belongs to the user); getNotificationChannel reads what the system has now.
// - notify(id, notification, { tag }): id is a 32-bit integer (RangeError otherwise); a channel that
//   was never created is NotFoundError. Without the permission (Android 13 and later) it does not
//   throw and nothing is shown, as in Java: areNotificationsEnabled says so.
// - Tapping a notification opens the App: notificationclick (NotificationEvent: id, tag, action,
//   data, activity) on application. A button gives its id as action. Swiping one away while the App
//   is running gives notificationclose (action '', activity null).
// - The runner revokes every declared permission before the run; this step grants
//   POST_NOTIFICATIONS from outside ("grant-permission"). It pulls the notification shade down
//   ("shade open"), taps a notification or a button by its text ("tap <text>"), swipes one away
//   ("swipe <dx> <dy> <text>") and pushes the shade back up ("shade close").
// - Turning the App's or a channel's notifications off in Settings (notificationsenabledchange,
//   channelblockchange) is not checked here: the runner has no way to do it.

/**
 * What was thrown: "没抛" (not thrown) if nothing was thrown, otherwise the error's name
 * @param {() => unknown} fn
 */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Waits until fn() is true, for at most ms milliseconds. true if it became true
 * @param {() => boolean} fn @param {number} ms
 */
async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await sleep(50);
  }
  return fn();
}

/** @param {string} what */
const request = (what) => { console.log('[acceptance] ' + what); };

const POST = 'android.permission.POST_NOTIFICATIONS';
const CHANNEL = 'nacre-acceptance';

/** @param {import('../main.js').StepContext} ctx */
export async function stepNotifications(ctx) {
  const { assert } = ctx;
  console.log('--- 本地通知 ---');
  if (ctx.activity === undefined) {
    assert('有页面', false, true);
    return;
  }
  const sdk = Build.VERSION.SDK_INT;
  const manager = application.notificationManager;
  assert('notificationManager 是 NotificationManager', manager instanceof NotificationManager, true);
  assert('notificationManager 每次读是同一个', application.notificationManager === manager, true);
  assert('NotificationManager 不能 new', thrown(() => new /** @type {any} */ (NotificationManager)()), 'TypeError');

  // ===== NotificationChannel =====
  const channel = new NotificationChannel({ id: CHANNEL, name: '验收', importance: 'high' });
  assert('渠道是冻结的', Object.isFrozen(channel), true);
  assert('id 读回', channel.id, CHANNEL);
  assert('name 读回', channel.name, '验收');
  assert('importance 读回', channel.importance, 'high');
  assert('description 默认 null', channel.description, null);
  assert('showBadge 默认 true', channel.showBadge, true);
  assert('lightColor 默认 null', channel.lightColor, null);
  assert('vibrationPattern 默认 null', channel.vibrationPattern, null);
  assert('lockscreenVisibility 默认 null', channel.lockscreenVisibility, null);
  assert('bypassDnd 默认 false', channel.bypassDnd, false);
  assert('sound 默认是系统的通知声音', channel.sound, 'content://settings/system/notification_sound');
  const custom = new NotificationChannel({
    id: 'nacre-custom', name: '自定义', importance: 'low', description: '说明', showBadge: false,
    lightColor: '#ff0000', vibrationPattern: [0, 100, 50, 100], sound: null,
  });
  assert('description 读回', custom.description, '说明');
  assert('lightColor 读回', custom.lightColor, '#ff0000');
  assert('vibrationPattern 读回', JSON.stringify(custom.vibrationPattern), '[0,100,50,100]');
  assert('vibrationPattern 是冻结的', Object.isFrozen(custom.vibrationPattern), true);
  // Only the system sets these two; init does not take them
  const tried = new NotificationChannel(/** @type {any} */ ({
    id: 'x', name: 'n', importance: 'low', lockscreenVisibility: 'secret', bypassDnd: true,
  }));
  assert('init 里的 lockscreenVisibility 不收', tried.lockscreenVisibility, null);
  assert('init 里的 bypassDnd 不收', tried.bypassDnd, false);
  assert('sound 给 null 是不出声', custom.sound, null);
  assert('渠道没有 id 抛 TypeError',
         thrown(() => new NotificationChannel(/** @type {any} */ ({ name: 'n', importance: 'low' }))), 'TypeError');
  assert('渠道的 name 是空串抛 TypeError',
         thrown(() => new NotificationChannel({ id: 'x', name: '', importance: 'low' })), 'TypeError');
  assert('渠道没有 importance 抛 TypeError',
         thrown(() => new NotificationChannel(/** @type {any} */ ({ id: 'x', name: 'n' }))), 'TypeError');
  assert('importance 写错抛 TypeError',
         thrown(() => new NotificationChannel({ id: 'x', name: 'n', importance: /** @type {any} */ ('max') })), 'TypeError');
  assert('振动的时长是负的抛 RangeError',
         thrown(() => new NotificationChannel({ id: 'x', name: 'n', importance: 'low', vibrationPattern: [-1] })), 'RangeError');

  manager.createNotificationChannel(channel);
  const created = manager.getNotificationChannel(CHANNEL);
  assert('建了以后读得到', created instanceof NotificationChannel, true);
  assert('读到的名字', created?.name, '验收');
  assert('读到的 importance', created?.importance, 'high');
  assert('系统的渠道 lockscreenVisibility 是 null', created?.lockscreenVisibility, null);
  assert('系统的渠道 bypassDnd 是 false', created?.bypassDnd, false);
  assert('notificationChannels 里有它', manager.notificationChannels.some((c) => c.id === CHANNEL), true);
  assert('notificationChannels 是冻结的', Object.isFrozen(manager.notificationChannels), true);
  assert('没建的渠道是 null', manager.getNotificationChannel('nacre-nothing'), null);
  manager.createNotificationChannel(new NotificationChannel({ id: CHANNEL, name: '验收 2', importance: 'high' }));
  assert('同一个 id 再建：名字改了', manager.getNotificationChannel(CHANNEL)?.name, '验收 2');
  assert('createNotificationChannel 的参数不对抛 TypeError',
         thrown(() => manager.createNotificationChannel(/** @type {any} */ ({ id: 'x' }))), 'TypeError');

  // ===== ANotification =====
  const notification = new ANotification({
    channelId: CHANNEL, contentTitle: '验收通知', contentText: '点我', data: { k: 1 },
  });
  assert('通知是冻结的', Object.isFrozen(notification), true);
  assert('channelId 读回', notification.channelId, CHANNEL);
  assert('contentTitle 读回', notification.contentTitle, '验收通知');
  assert('subText 默认 null', notification.subText, null);
  assert('autoCancel 默认 false', notification.autoCancel, false);
  assert('visibility 默认 private', notification.visibility, 'private');
  assert('actions 默认空数组', JSON.stringify(notification.actions), '[]');
  assert('data 读回', JSON.stringify(notification.data), '{"k":1}');
  assert('number 默认 0', notification.number, 0);
  assert('showWhen 默认 false', notification.showWhen, false);
  assert('showWhen 读回', new ANotification({ channelId: CHANNEL, showWhen: /** @type {any} */ (1) }).showWhen, true);
  assert('没有 colorized', 'colorized' in notification, false);
  assert('通知没有 channelId 抛 TypeError', thrown(() => new ANotification(/** @type {any} */ ({}))), 'TypeError');
  assert('按钮超过 3 个抛 RangeError',
         thrown(() => new ANotification({
           channelId: CHANNEL,
           actions: [1, 2, 3, 4].map((n) => ({ id: 'a' + n, title: 't' + n })),
         })), 'RangeError');
  assert('按钮没有 id 抛 TypeError',
         thrown(() => new ANotification({ channelId: CHANNEL, actions: [/** @type {any} */ ({ title: 't' })] })), 'TypeError');
  assert('data 里有函数抛 DataCloneError',
         thrown(() => new ANotification({ channelId: CHANNEL, data: /** @type {any} */ ({ f: () => 1 }) })), 'DataCloneError');
  assert('color 写错抛 TypeError', thrown(() => new ANotification({ channelId: CHANNEL, color: '#GGG' })), 'TypeError');
  assert('visibility 写错抛 TypeError',
         thrown(() => new ANotification({ channelId: CHANNEL, visibility: /** @type {any} */ ('hidden') })), 'TypeError');
  assert('进度的 max 是负的抛 RangeError',
         thrown(() => new ANotification({ channelId: CHANNEL, progress: { max: -1, progress: 0 } })), 'RangeError');
  assert('样式写错抛 TypeError',
         thrown(() => new ANotification({ channelId: CHANNEL, style: /** @type {any} */ ({ type: 'media' }) })), 'TypeError');

  // ===== notify: checked on the spot =====
  assert('id 超出 32 位抛 RangeError', thrown(() => manager.notify(2 ** 31, notification)), 'RangeError');
  assert('通知不对抛 TypeError', thrown(() => manager.notify(1, /** @type {any} */ ({}))), 'TypeError');
  assert('渠道没建抛 NotFoundError',
         thrown(() => manager.notify(1, new ANotification({ channelId: 'nacre-nothing', contentTitle: 'x' }))), 'NotFoundError');
  try {
    manager.notify(1, new ANotification({ channelId: 'nacre-nothing', contentTitle: 'x' }));
  } catch (err) {
    // Java does not fail there, so there is nothing to put in cause
    assert('渠道没建：没有 cause', /** @type {any} */ (err).cause, undefined);
  }

  if (sdk >= 33) {
    assert('13 起一开始没有通知权限', manager.areNotificationsEnabled, false);
    manager.notify(9, notification);
    await sleep(500);
    assert('没权限时 notify 不抛、也不显示', manager.activeNotifications.length, 0);
    request('grant-permission ' + POST);
    assert('从外面给了通知权限', await waitFor(() => manager.areNotificationsEnabled, 10000), true);
  } else {
    assert('12 及以下通知默认开着', manager.areNotificationsEnabled, true);
  }

  // ===== Posting and tapping =====
  manager.notify(1, notification, { tag: 'acc' });
  assert('发出去以后在 activeNotifications 里',
         await waitFor(() => manager.activeNotifications.some((n) => n.id === 1 && n.tag === 'acc'), 3000), true);
  const active = manager.activeNotifications.find((n) => n.id === 1);
  assert('activeNotifications 是冻结的', Object.isFrozen(manager.activeNotifications), true);
  assert('activeNotifications 的 channelId', active?.channelId, CHANNEL);
  assert('activeNotifications 的 data', JSON.stringify(active?.data), '{"k":1}');
  assert('activeNotifications 的 postTime 是刚才', Math.abs((active?.postTime ?? 0) - Date.now()) < 60000, true);

  /** @type {NotificationEvent[]} */
  const clicks = [];
  /** @param {NotificationEvent} e */
  const onClick = (e) => { clicks.push(e); };
  application.addEventListener('notificationclick', onClick);
  request('shade open');
  await sleep(1500);
  request('tap 验收通知');
  assert('点通知：收到 notificationclick', await waitFor(() => clicks.length > 0, 10000), true);
  const click = clicks[0];
  if (click) {
    assert('notificationclick 是 NotificationEvent', click instanceof NotificationEvent, true);
    assert('notificationclick 发在 application 上', click.target === application, true);
    assert('notificationclick 的 id', click.id, 1);
    assert('notificationclick 的 tag', click.tag, 'acc');
    assert('点的是通知本身：action 是空串', click.action, '');
    assert('notificationclick 的 data', JSON.stringify(click.data), '{"k":1}');
    assert('notificationclick 带着页面', click.activity instanceof Activity, true);
  }
  assert('autoCancel 是 false：点了还在', manager.activeNotifications.some((n) => n.id === 1), true);

  manager.notify(2, new ANotification({
    channelId: CHANNEL, contentTitle: '带按钮', autoCancel: true, actions: [{ id: 'reply', title: '回复它' }],
  }));
  await sleep(500);
  request('shade open');
  await sleep(1500);
  request('tap 回复它');
  assert('点按钮：收到 action 是 reply 的 notificationclick',
         await waitFor(() => clicks.some((e) => e.id === 2 && e.action === 'reply'), 10000), true);

  // ===== Swiping one away =====
  /** @type {NotificationEvent[]} */
  const closes = [];
  /** @param {NotificationEvent} e */
  const onClose = (e) => { closes.push(e); };
  application.addEventListener('notificationclose', onClose);
  manager.notify(3, new ANotification({ channelId: CHANNEL, contentTitle: '划掉我', data: 'bye' }));
  await sleep(500);
  request('shade open');
  await sleep(1500);
  request('swipe 800 0 划掉我');
  assert('划掉：收到 notificationclose', await waitFor(() => closes.length > 0, 10000), true);
  const close = closes[0];
  if (close) {
    assert('notificationclose 的 id', close.id, 3);
    assert('notificationclose 的 action 是空串', close.action, '');
    assert('notificationclose 的 activity 是 null', close.activity, null);
    assert('notificationclose 的 data', close.data, 'bye');
  }
  request('shade close');
  await sleep(1000);

  // ===== Cancelling =====
  manager.notify(4, notification);
  await waitFor(() => manager.activeNotifications.some((n) => n.id === 4), 3000);
  manager.cancel(4);
  assert('cancel 之后不在了', await waitFor(() => !manager.activeNotifications.some((n) => n.id === 4), 3000), true);
  const closesBefore = closes.length;
  manager.cancelAll();
  assert('cancelAll 之后一个都不剩', await waitFor(() => manager.activeNotifications.length === 0, 3000), true);
  await sleep(500);
  assert('cancel 不算划掉：没有 notificationclose', closes.length, closesBefore);
  application.removeEventListener('notificationclick', onClick);
  application.removeEventListener('notificationclose', onClose);

  // ===== Event classes =====
  const made = new NotificationEvent('notificationclick', { id: 7, action: 'x' });
  assert('NotificationEvent 的 id', made.id, 7);
  assert('NotificationEvent 的 tag 默认 null', made.tag, null);
  assert('NotificationEvent 的 data 默认 null', made.data, null);
  assert('NotificationEvent 的 activity 默认 null', made.activity, null);
  assert('NotificationEvent 没有 id 抛 TypeError',
         thrown(() => new NotificationEvent('notificationclick', /** @type {any} */ ({}))), 'TypeError');
  const block = new ChannelBlockChangeEvent('channelblockchange', { channelId: CHANNEL, isBlocked: true });
  assert('ChannelBlockChangeEvent 的字段', block.channelId + ' ' + block.isBlocked, CHANNEL + ' true');
  assert('ChannelBlockChangeEvent 没有 channelId 抛 TypeError',
         thrown(() => new ChannelBlockChangeEvent('channelblockchange', /** @type {any} */ ({ isBlocked: true }))), 'TypeError');

  manager.deleteNotificationChannel(CHANNEL);
  assert('删了渠道以后读是 null', manager.getNotificationChannel(CHANNEL), null);
}
