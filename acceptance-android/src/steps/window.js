// The activity's window: orientation, system bars, secure windows, brightness, split screen,
// window focus, the volume keys' stream, the recents screenshot, reporting fully drawn, keeping the
// screen on, closing the activity and moving it to the back.
//
// Following the general rules for binding classes and the way activity.softInputAdjust was done,
// window settings are properties on the activity:
// - requestedOrientation (an enum, Java's SCREEN_ORIENTATION_*), isSecure (FLAG_SECURE: the window
//   comes out black in screenshots and screen recordings), screenBrightness (0–1, null follows the
//   system). Only JS changes them, so there are no change events. A misspelled enum name logs a
//   warning and leaves the value unchanged; a brightness outside 0–1 throws RangeError. After the
//   activity is destroyed they can still be read and written, but have no effect.
// - isInMultiWindowMode and multiwindowmodechange (no data, dispatched on the next turn): split
//   screen is entered and left with the runner's "split on / off".
// - windowInsetsController (WindowInsetsController, one per activity, can't be new'd): hide() /
//   show() take an array of inset types; systemBarsBehavior and systemBarsAppearance (an array of
//   names) are state. Whether a bar is showing is activity.windowInsets.isVisible(type), and it
//   changes with windowinsetschange.
// - hasWindowFocus and focus / blur (plain Events, dispatched on the next turn): the window gains
//   and loses focus with the runner's "shade open / close" (the notification shade takes focus).
// - volumeControlStream (an enum, null follows the system: which volume the volume keys change),
//   recentsScreenshotEnabled (Android 13 and later; false shows a blank card in recents): only JS
//   changes them; after the activity is destroyed they can still be read and written, with no
//   effect.
// - finish(), finishAndRemoveTask(), moveTaskToBack({ nonRoot }), reportFullyDrawn(): actions,
//   InvalidStateError once the activity is destroyed.
// - view.keepScreenOn: state on View; the screen stays on while the view is showing.
//
// Whether a secure window really comes out black is checked with a screenshot through the test
// server's /pixel on the Mac. What is not checked by machine: the status bar icons turning dark,
// the brightness actually changing, the screen actually staying on, which volume the volume keys
// change, the recents card, the startup time reportFullyDrawn reports.
import { TEST_SERVER_ORIGIN } from '../../../acceptance/src/test-server-config.js';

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

/**
 * Runs fn and collects the warnings logged meanwhile (the first argument of console.warn), joined
 * with ' | '; an empty string if there were none
 * @param {() => unknown} fn
 */
function warnings(fn) {
  const original = console.warn;
  /** @type {string[]} */
  const seen = [];
  console.warn = (/** @type {unknown} */ first) => { seen.push(String(first)); };
  try {
    fn();
  } finally {
    console.warn = original;
  }
  return seen.join(' | ');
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

/**
 * The next event of this type on application, or null after ms
 * @param {string} type @param {number} ms
 * @returns {Promise<ActivityEvent | null>}
 */
function nextApplicationEvent(type, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      application.removeEventListener(type, listener);
      resolve(null);
    }, ms);
    /** @param {Event} e */
    function listener(e) {
      clearTimeout(timer);
      application.removeEventListener(type, listener);
      resolve(/** @type {ActivityEvent} */ (e));
    }
    application.addEventListener(type, listener);
  });
}

/** The color of the pixel at the center of the screen, or null if the test server can't tell */
async function centerPixel() {
  try {
    const res = await fetch(TEST_SERVER_ORIGIN + '/pixel?fx=0.5&fy=0.5');
    if (!res.ok) return null;
    const p = /** @type {{ r: number, g: number, b: number }} */ (await res.json());
    return [p.r, p.g, p.b].join(',');
  } catch {
    return null;
  }
}

/**
 * @param {import('../main.js').StepContext} ctx
 */
export async function stepWindow(ctx) {
  const { assert } = ctx;
  /** @type {any} */
  const activity = ctx.activity;
  if (activity === undefined) return;
  console.log('  --- 窗口 ---');
  /** @type {any} */
  const g = globalThis;

  // A red page filling the window: the screenshots look at its center
  const page = new FrameLayout();
  page.background = new ColorDrawable('#ff0000');
  activity.contentView = page;
  await sleep(500);

  // ===== Orientation =====
  assert('requestedOrientation 默认 unspecified', activity.requestedOrientation, 'unspecified');
  assert('requestedOrientation 写错打警告',
         warnings(() => { activity.requestedOrientation = 'sideways'; }) !== '', true);
  assert('写错值不变', activity.requestedOrientation, 'unspecified');
  activity.requestedOrientation = 'landscape';
  assert('写 landscape 读回', activity.requestedOrientation, 'landscape');
  assert('转成横屏', await waitFor(() => activity.configuration.orientation === 'landscape', 5000), true);
  activity.requestedOrientation = 'unspecified';
  assert('写回 unspecified 之后转回竖屏', await waitFor(() => activity.configuration.orientation === 'portrait', 5000), true);
  activity.requestedOrientation = 'sensorPortrait';
  assert('多个单词的名字读回', activity.requestedOrientation, 'sensorPortrait');
  activity.requestedOrientation = 'unspecified';
  // The configuration changes when the rotation starts; the rotation animation runs on for a while
  // and a screenshot taken during it is darker. Wait for it to finish before the screenshots below
  await sleep(1500);

  // ===== Secure window =====
  assert('isSecure 默认 false', activity.isSecure, false);
  assert('不是安全窗口时截图看得到红色', await centerPixel(), '255,0,0');
  activity.isSecure = true;
  assert('isSecure 写 true 读回', activity.isSecure, true);
  await sleep(500);
  assert('安全窗口截图是黑的', await centerPixel(), '0,0,0');
  activity.isSecure = 0;
  assert('isSecure 照 Web IDL 转成布尔', activity.isSecure, false);
  await sleep(500);
  assert('关掉之后截图又看得到红色', await centerPixel(), '255,0,0');

  // ===== Brightness =====
  assert('screenBrightness 默认 null（跟着系统）', activity.screenBrightness, null);
  activity.screenBrightness = 0.3;
  assert('screenBrightness 写 0.3 读回 0.3', activity.screenBrightness, 0.3);
  activity.screenBrightness = '1';
  assert('screenBrightness 照 Web IDL 转成数', activity.screenBrightness, 1);
  assert('大于 1 抛 RangeError', thrown(() => { activity.screenBrightness = 1.5; }), 'RangeError');
  assert('小于 0 抛 RangeError', thrown(() => { activity.screenBrightness = -0.1; }), 'RangeError');
  assert('不是数抛 TypeError', thrown(() => { activity.screenBrightness = 'abc'; }), 'TypeError');
  assert('写错值不变', activity.screenBrightness, 1);
  activity.screenBrightness = null;
  assert('写 null 跟着系统', activity.screenBrightness, null);
  activity.screenBrightness = 0;
  assert('0 是最暗', activity.screenBrightness, 0);
  activity.screenBrightness = undefined;
  assert('写 undefined 也是跟着系统', activity.screenBrightness, null);

  // ===== Keeping the screen on =====
  const free = new View();
  assert('keepScreenOn 默认 false', free.keepScreenOn, false);
  // @ts-expect-error a string, converted to a boolean per Web IDL
  free.keepScreenOn = 'yes';
  assert('keepScreenOn 照 Web IDL 转成布尔', free.keepScreenOn, true);
  page.addView(free);
  assert('挂上之后读回 true', free.keepScreenOn, true);
  free.keepScreenOn = false;
  assert('挂着写 false 读回', free.keepScreenOn, false);
  page.removeView(free);

  // ===== System bars =====
  assert('有 WindowInsetsController 这个类', typeof g.WindowInsetsController, 'function');
  const wic = activity.windowInsetsController;
  assert('windowInsetsController 是 WindowInsetsController', wic instanceof g.WindowInsetsController, true);
  assert('每次读到的是同一个对象', activity.windowInsetsController === wic, true);
  assert('new WindowInsetsController() 抛 TypeError', thrown(() => new g.WindowInsetsController()), 'TypeError');
  if (wic instanceof g.WindowInsetsController) {
    assert('systemBarsBehavior 默认 default', wic.systemBarsBehavior, 'default');
    wic.systemBarsBehavior = 'showTransientBarsBySwipe';
    assert('systemBarsBehavior 写了读回', wic.systemBarsBehavior, 'showTransientBarsBySwipe');
    assert('systemBarsBehavior 写错打警告', warnings(() => { wic.systemBarsBehavior = 'never'; }) !== '', true);
    assert('写错值不变', wic.systemBarsBehavior, 'showTransientBarsBySwipe');
    wic.systemBarsBehavior = 'default';

    const appearance = wic.systemBarsAppearance;
    // Measured, not asserted: the starting appearance, and isVisible('systemBars') (Java: all three
    // bars, including the caption bar a phone doesn't have)
    console.log('  systemBarsAppearance 一开始是 ' + JSON.stringify(appearance) +
                '，isVisible(systemBars) = ' + activity.windowInsets?.isVisible('systemBars'));
    assert('systemBarsAppearance 是数组', Array.isArray(appearance), true);
    wic.systemBarsAppearance = ['lightStatusBars', 'lightNavigationBars'];
    assert('systemBarsAppearance 写了读回',
           wic.systemBarsAppearance.slice().sort().join(','), 'lightNavigationBars,lightStatusBars');
    wic.systemBarsAppearance = [];
    assert('写空数组读回空数组', wic.systemBarsAppearance.join(','), '');
    assert('有一个名字写错打警告',
           warnings(() => { wic.systemBarsAppearance = ['lightStatusBars', 'dark']; }) !== '', true);
    assert('有一个名字写错整次不生效', wic.systemBarsAppearance.join(','), '');
    wic.systemBarsAppearance = appearance;

    assert('一开始状态栏在显示', activity.windowInsets?.isVisible('statusBars'), true);
    assert('isVisible 的类型写错抛 TypeError', thrown(() => activity.windowInsets?.isVisible('status')), 'TypeError');
    let changes = 0;
    const onInsets = () => { changes++; };
    activity.addEventListener('windowinsetschange', onInsets);
    wic.hide(['statusBars']);
    assert('hide 之后来了 windowinsetschange', await waitFor(() => changes > 0, 3000), true);
    assert('hide 之后状态栏不显示', await waitFor(() => activity.windowInsets?.isVisible('statusBars') === false, 3000), true);
    assert('状态栏藏起来之后它的边衬是 0', activity.windowInsets?.statusBars.top, 0);
    assert('导航栏还在', activity.windowInsets?.isVisible('navigationBars'), true);
    wic.show(['statusBars']);
    assert('show 之后状态栏又显示了', await waitFor(() => activity.windowInsets?.isVisible('statusBars') === true, 3000), true);
    wic.hide(['systemBars']);
    assert('hide systemBars 藏起两种栏',
           await waitFor(() => activity.windowInsets?.isVisible('statusBars') === false &&
                               activity.windowInsets?.isVisible('navigationBars') === false, 3000), true);
    wic.show(['systemBars']);
    assert('show systemBars 都回来',
           await waitFor(() => activity.windowInsets?.isVisible('statusBars') === true &&
                               activity.windowInsets?.isVisible('navigationBars') === true, 3000), true);
    activity.removeEventListener('windowinsetschange', onInsets);
    assert('hide 不认识的类型抛 TypeError', thrown(() => wic.hide(['status'])), 'TypeError');
    assert('hide 藏不了的类型抛 TypeError', thrown(() => wic.hide(['systemGestures'])), 'TypeError');
    assert('hide 不给数组抛 TypeError', thrown(() => wic.hide('statusBars')), 'TypeError');
    assert('show 不带参数抛 TypeError', thrown(() => wic.show()), 'TypeError');
  }

  // ===== Split screen =====
  assert('全屏时 isInMultiWindowMode 是 false', activity.isInMultiWindowMode, false);
  let modeChanges = 0;
  const onMode = () => { modeChanges++; };
  activity.addEventListener('multiwindowmodechange', onMode);
  request('split on');
  assert('进分屏来了 multiwindowmodechange', await waitFor(() => modeChanges >= 1, 8000), true);
  assert('分屏时 isInMultiWindowMode 是 true', activity.isInMultiWindowMode, true);
  request('split off');
  assert('出分屏又来了 multiwindowmodechange', await waitFor(() => modeChanges >= 2, 8000), true);
  assert('出分屏之后 isInMultiWindowMode 是 false', activity.isInMultiWindowMode, false);
  activity.removeEventListener('multiwindowmodechange', onMode);
  await sleep(1000);

  // ===== Window focus =====
  const anyActivity = /** @type {any} */ (activity);
  assert('在前台时 hasWindowFocus 是 true', activity.hasWindowFocus, true);
  assert('hasWindowFocus 只读', thrown(() => { anyActivity.hasWindowFocus = false; }), 'TypeError');
  /** @type {string[]} */
  const focusLog = [];
  /** @type {Event[]} */
  const focusEvents = [];
  /** @param {Event} e */
  const onWindowFocus = (e) => { focusEvents.push(e); focusLog.push(e.type + ':' + activity.hasWindowFocus); };
  activity.addEventListener('blur', onWindowFocus);
  activity.addEventListener('focus', onWindowFocus);
  request('shade open');
  assert('拉下通知栏：来了 blur，这时 hasWindowFocus 是 false',
         await waitFor(() => focusLog.includes('blur:false'), 8000), true);
  request('shade close');
  assert('收起通知栏：来了 focus，这时 hasWindowFocus 是 true',
         await waitFor(() => focusLog.includes('focus:true'), 8000), true);
  assert('先 blur 后 focus，各一次', focusLog.join(','), 'blur:false,focus:true');
  assert('focus 和 blur 是普通的 Event', focusEvents.every((e) => Object.getPrototypeOf(e) === Event.prototype), true);
  assert('focus 和 blur 不能取消', focusEvents.every((e) => e.cancelable === false), true);
  activity.removeEventListener('blur', onWindowFocus);
  activity.removeEventListener('focus', onWindowFocus);

  // ===== The screenshot in the recent apps (Android 13 and later) =====
  assert('Android 13 起页面上有 recentsScreenshotEnabled', 'recentsScreenshotEnabled' in activity, Build.VERSION.SDK_INT >= 33);
  if ('recentsScreenshotEnabled' in activity) {
    assert('recentsScreenshotEnabled 默认 true', activity.recentsScreenshotEnabled, true);
    activity.recentsScreenshotEnabled = false;
    assert('recentsScreenshotEnabled 写 false 读回', activity.recentsScreenshotEnabled, false);
    anyActivity.recentsScreenshotEnabled = 1;
    assert('recentsScreenshotEnabled = 1 转成 true', activity.recentsScreenshotEnabled, true);
  }

  // ===== Which sound the volume keys change =====
  assert('volumeControlStream 默认 null（跟着系统）', activity.volumeControlStream, null);
  activity.volumeControlStream = 'music';
  assert('volumeControlStream 写 music 读回', activity.volumeControlStream, 'music');
  assert('volumeControlStream 写错：打警告',
         warnings(() => { anyActivity.volumeControlStream = 'loud'; }),
         '[Nacre] volumeControlStream has no value "loud"; expected one of: ' +
         ['voiceCall', 'system', 'ring', 'music', 'alarm', 'notification', 'dtmf', 'accessibility']
           .concat(Build.VERSION.SDK_INT >= 37 ? ['assistant'] : []).join(' / ') + ', ignored');
  assert('写错之后 volumeControlStream 不变', activity.volumeControlStream, 'music');
  activity.volumeControlStream = null;
  assert('volumeControlStream = null 回到跟着系统', activity.volumeControlStream, null);

  // ===== The first screen is complete =====
  assert('reportFullyDrawn() 不抛，返回 undefined', activity.reportFullyDrawn(), undefined);

  // ===== Moving to the back =====
  assert('moveTaskToBack 的参数不是对象抛 TypeError', thrown(() => activity.moveTaskToBack(true)), 'TypeError');
  const moved = activity.moveTaskToBack();
  assert('moveTaskToBack 返回 true', moved, true);
  assert('退到后台之后停下', await waitFor(() => activity.lifecycleState === 'created', 5000), true);
  request('relaunch');
  assert('再打开回到前台', await waitFor(() => activity.lifecycleState === 'resumed', 8000), true);
  assert('还是同一个页面', application.activities.includes(activity), true);

  // ===== Closing the activity =====
  activity.requestedOrientation = 'portrait';
  const destroyed = nextApplicationEvent('activitydestroy', 10000);
  activity.finish();
  const gone = await destroyed;
  assert('finish 之后来了 activitydestroy', gone?.activity === activity, true);
  ctx.destroyedActivity = activity;
  // Destroyed: the window settings can still be read and written, without effect; actions throw
  assert('销毁之后 requestedOrientation 还读得到', activity.requestedOrientation, 'portrait');
  activity.requestedOrientation = 'landscape';
  assert('销毁之后 requestedOrientation 写了读回', activity.requestedOrientation, 'landscape');
  activity.screenBrightness = 0.5;
  assert('销毁之后 screenBrightness 写了读回', activity.screenBrightness, 0.5);
  assert('销毁之后 isInMultiWindowMode 还读得到', activity.isInMultiWindowMode, false);
  assert('销毁之后 finish 抛 InvalidStateError', thrown(() => activity.finish()), 'InvalidStateError');
  assert('销毁之后 moveTaskToBack 抛 InvalidStateError', thrown(() => activity.moveTaskToBack()), 'InvalidStateError');
  assert('销毁之后 hide 抛 InvalidStateError', thrown(() => wic.hide(['statusBars'])), 'InvalidStateError');
  assert('销毁之后 systemBarsBehavior 还读得到', wic.systemBarsBehavior, 'default');
  assert('销毁之后 hasWindowFocus 是 false', activity.hasWindowFocus, false);
  activity.volumeControlStream = 'alarm';
  assert('销毁之后 volumeControlStream 写了读回', activity.volumeControlStream, 'alarm');
  if ('recentsScreenshotEnabled' in activity) {
    activity.recentsScreenshotEnabled = false;
    assert('销毁之后 recentsScreenshotEnabled 写了读回', activity.recentsScreenshotEnabled, false);
  }
  assert('销毁之后 reportFullyDrawn 抛 InvalidStateError', thrown(() => activity.reportFullyDrawn()), 'InvalidStateError');

  /** @returns {Promise<any>} */
  const reopen = async () => {
    const created = nextApplicationEvent('activitycreate', 15000);
    request('relaunch');
    const e = await created;
    return e === null ? null : e.activity;
  };
  const second = await reopen();
  assert('再打开得到新页面', second !== null && second !== activity, true);
  if (second === null) return;
  ctx.activity = second;
  assert('新页面的 requestedOrientation 是 unspecified', second.requestedOrientation, 'unspecified');

  const removed = nextApplicationEvent('activitydestroy', 10000);
  second.finishAndRemoveTask();
  assert('finishAndRemoveTask 之后来了 activitydestroy', (await removed)?.activity === second, true);
  const third = await reopen();
  assert('再打开得到新页面', third !== null && third !== second, true);
  if (third !== null) ctx.activity = third;
}
