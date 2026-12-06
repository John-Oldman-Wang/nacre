// Closing and reopening the activity: the runtime lives and dies with the App's process, not with
// the activity.
//
// Pressing back finishes the activity (an activity started by adb finishes when back is pressed),
// and the runtime keeps running; opening it again with am start gives a new activity in the same
// process, main.js does not run again, and the new activity comes from activitycreate. The views
// created on the old activity are still the same JS objects; put into the new activity, they are
// rebuilt there.
//
// After the activity is destroyed, the native side lets go of the activity itself and the Java
// objects created with it, whether or not JS still holds them: with JS holding the destroyed
// activity, the views that were attached to it, and the ObjectAnimators that moved those views, the
// old activity is still gone from Java (a Java heap dump counts activity instances, only on Debug:
// the system does not allow heap dumps of Release packages). Every member of the destroyed activity
// gets its value from JS.
//
// Logs "[acceptance] key back", "[acceptance] relaunch", "[acceptance] tap <text on a view>", which
// android/scripts/run-device.sh carries out. Placed last among the activity steps: afterwards
// ctx.activity is the new activity.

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
 * Whether what was thrown is a DOMException
 * @param {() => unknown} fn
 */
function thrownDOMException(fn) {
  try {
    fn();
    return false;
  } catch (err) {
    return err instanceof DOMException;
  }
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Waits until check() holds, for at most ms milliseconds. Returns the result of the last check()
 * @param {() => boolean} check
 * @param {number} ms
 */
async function until(check, ms) {
  const end = performance.now() + ms;
  while (!check() && performance.now() < end) await sleep(50);
  return check();
}

/**
 * Writes all fields of a snapshot (getters on the prototype included) as one line, for comparing
 * two snapshots
 * @param {object} snapshot
 */
function fieldsOf(snapshot) {
  /** @type {Record<string, unknown>} */
  const out = {};
  for (const key in snapshot) out[key] = /** @type {Record<string, unknown>} */ (snapshot)[key];
  return JSON.stringify(out);
}

/**
 * Asks the test server on the Mac to dump this App's Java heap and count the instances of className
 * and its subclasses (/heap in acceptance/scripts/test-server.mjs). null for Release packages,
 * which cannot be dumped; the message on error
 * @param {string} className
 * @returns {Promise<{ count: number | null } | { error: string }>}
 */
async function heapCount(className) {
  try {
    const res = await fetch(TEST_SERVER_ORIGIN + '/heap?package=' + application.packageName + '&class=' + className);
    const body = await res.json();
    if (!res.ok) return { error: '/heap ' + res.status + ': ' + body.error };
    return { count: body.debuggable ? body.count : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Keeps counting how many times a view has been tapped (the listener stays once added)
 * @param {EventTarget} target
 */
function clickCounter(target) {
  const c = { count: 0, wake: /** @type {(() => void) | null} */ (null) };
  target.addEventListener('click', () => {
    c.count++;
    if (c.wake !== null) c.wake();
  });
  return c;
}

/**
 * Waits until the count reaches n, for at most ms milliseconds. true if it did
 * @param {{ count: number, wake: (() => void) | null }} c
 * @param {number} n
 * @param {number} ms
 * @returns {Promise<boolean>}
 */
function untilClicked(c, n, ms) {
  return new Promise((resolve) => {
    if (c.count >= n) { resolve(true); return; }
    const timer = setTimeout(() => { c.wake = null; resolve(false); }, ms);
    c.wake = () => {
      if (c.count < n) return;
      clearTimeout(timer);
      c.wake = null;
      resolve(true);
    };
  });
}

/**
 * Waits for the next type event on application, for at most ms milliseconds; onEvent runs during
 * the dispatch and its return value is passed out.
 * null if none came
 * @template T
 * @param {string} type
 * @param {number} ms
 * @param {(e: ActivityEvent) => T} onEvent
 * @returns {Promise<T | null>}
 */
function nextApplicationEvent(type, ms, onEvent) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      application.removeEventListener(type, listener);
      resolve(null);
    }, ms);
    /** @param {Event} e */
    function listener(e) {
      clearTimeout(timer);
      application.removeEventListener(type, listener);
      resolve(onEvent(/** @type {ActivityEvent} */ (e)));
    }
    application.addEventListener(type, listener);
  });
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepActivityLifecycle(ctx) {
  const { assert } = ctx;
  const old = ctx.activity;
  if (old === undefined) return;

  // ===== Before closing: a tree attached to the activity =====
  const tree = new LinearLayout();
  tree.orientation = 'vertical';
  tree.paddingTop = 160;
  const inner = new TextView();
  inner.text = '旧页面上的字';
  tree.addView(inner);
  old.contentView = tree;
  // A listener added while attached, and kept: it must still receive events after being put into
  // the new activity
  const innerClicks = clickCounter(inner);

  // Another view is attached first, gets a listener, then is detached: its native stand-in stays
  // and belongs to the old activity
  const leftover = new TextView();
  leftover.text = '留着替身的字';
  tree.addView(leftover);
  const leftoverClicks = clickCounter(leftover);
  tree.removeView(leftover);
  assert('关之前：拿下来的视图是自由的', leftover.activity, null);

  // Other native objects created on the activity: a background (Drawable), a gesture detector
  // (created with the activity), a running animation. All are released when the activity is
  // destroyed
  inner.background = new ColorDrawable('#ffe0e0');
  const detector = new GestureDetector();
  detector.view = inner;
  detector.addEventListener('singletapup', () => {});
  /** @type {boolean | string} */
  let animationResult = '还没兑现';
  inner.animate({ alpha: 0.5 }, { duration: 60000 }).then(
    (finished) => { animationResult = finished; },
    (err) => { animationResult = '拒绝了：' + (err instanceof Error ? err.name : String(err)); });
  // Three ObjectAnimators that JS keeps holding (still used after the heap count): one has
  // finished, one was only set to its midpoint and never played, one is still playing when the
  // activity closes.
  // The Java ObjectAnimator holds the target view and the view holds the activity; in all three
  // cases Java must let go of the target
  const moved = new TextView();
  moved.text = '动过的字';
  tree.addView(moved);
  const pendingWeb = new WebView();
  pendingWeb.layout.width = 'matchParent';
  pendingWeb.layout.height = 40;
  tree.addView(pendingWeb);
  /** @type {string} */
  let loadResult = '还没兑现';
  pendingWeb.webContents.loadURL(TEST_SERVER_ORIGIN + '/endless').then(
    () => { loadResult = '兑现'; },
    (err) => { loadResult = '拒绝了：' + (err instanceof Error ? err.name : String(err)); });
  const slowFilePath = application.fileSystem.files + '/acceptance-destroy-loadfile.html';
  await application.fileSystem.writeText(
    slowFilePath,
    '<!doctype html><script src="' + TEST_SERVER_ORIGIN + '/chunks?count=1&size=1&delay=15000&type=text/javascript"></script>');
  const pendingFileWeb = new WebView();
  pendingFileWeb.layout.width = 'matchParent';
  pendingFileWeb.layout.height = 40;
  tree.addView(pendingFileWeb);
  /** @type {string} */
  let fileLoadResult = '还没兑现';
  pendingFileWeb.webContents.loadFile(slowFilePath).then(
    () => { fileLoadResult = '兑现'; },
    (err) => { fileLoadResult = '拒绝了：' + (err instanceof Error ? err.name : String(err)); });
  const played = new ObjectAnimator({ target: moved, propertyName: 'translationX', values: [0, 8], duration: 50 });
  let playedEnds = 0;
  played.addEventListener('end', () => { playedEnds++; });
  played.start();
  assert('关之前：播一次的 ObjectAnimator 跑完了', await until(() => playedEnds === 1, 5000), true);
  const posed = new ObjectAnimator({ target: moved, propertyName: 'translationY', values: [0, 8], duration: 1000 });
  posed.currentPlayTime = 500;
  assert('关之前：只拨到中间的 ObjectAnimator 没在播', posed.isRunning, false);
  assert('关之前：拨到中间，目标上的值跟着变了', moved.translationY > 0 && moved.translationY < 8, true);
  const looping = new ObjectAnimator({ target: moved, propertyName: 'alpha', values: [1, 0.6], duration: 1000,
                                       repeatCount: Infinity });
  /** @type {string[]} */
  const loopLog = [];
  looping.addEventListener('cancel', () => { loopLog.push('cancel'); });
  looping.addEventListener('end', () => { loopLog.push('end'); });
  looping.start();

  // false is already the default; write it once and read it back after destruction (writing true
  // would stop back from closing the activity)
  old.handlesBack = false;
  // Write a non-default value and read it back after destruction
  /** @type {any} */ (old).softInputAdjust = 'resize';

  // The activity's stop is dispatched on the next turn: when back closes it, stop arrives after
  // activitydestroy, still on the same object
  let destroyDispatched = false;
  let stopSeen = /** @type {{ afterDestroy: boolean, sameTarget: boolean, state: string } | null} */ (null);
  old.addEventListener('stop', (e) => {
    stopSeen = { afterDestroy: destroyDispatched, sameTarget: e.target === old, state: old.lifecycleState };
  });

  // ===== Press back: the activity finishes =====
  const atDestroy = nextApplicationEvent('activitydestroy', 15000, (e) => {
    destroyDispatched = true;
    return {
      isActivityEvent: e instanceof ActivityEvent,
      cancelable: e.cancelable,
      targetIsApplication: e.target === application,
      sameActivity: e.activity === old,
      stillListed: application.activities.includes(old),
      contentStillThere: old.contentView === tree,
      stillAttached: tree.activity === old && inner.activity === old,
      configuration: fieldsOf(old.configuration),
      viewConfiguration: fieldsOf(old.viewConfiguration),
    };
  });
  console.log('[acceptance] key back');
  const seen = await atDestroy;
  assert('按返回之后 15 秒内收到了 activitydestroy', seen !== null, true);
  if (seen === null) return;
  assert('activitydestroy 的事件是 ActivityEvent', seen.isActivityEvent, true);
  assert('activitydestroy 不可取消', seen.cancelable, false);
  assert('activitydestroy 的 target 是 application', seen.targetIsApplication, true);
  assert('activitydestroy 的 activity 是结束的那个页面', seen.sameActivity, true);
  assert('派发时 application.activities 里还有它', seen.stillListed, true);
  assert('派发时它的 contentView 还是那棵树', seen.contentStillThere, true);
  assert('派发时那棵树还挂在它上面', seen.stillAttached, true);

  // ===== After the dispatch =====
  assert('派发完之后 application.activities 里没有它了', application.activities.includes(old), false);
  assert('派发完之后 application.activities 是空数组', application.activities.length, 0);
  assert('它原来的内容变成自由的', tree.activity, null);
  assert('内容的子视图也是自由的', inner.activity, null);
  assert('内容还是那棵树（JS 里的树不动）',
         tree.children.length === 4 && tree.children[0] === inner && tree.children[1] === moved &&
         tree.children[2] === pendingWeb && tree.children[3] === pendingFileWeb, true);
  assert('内容的 parent 是 null', tree.parent, null);
  assert('销毁的页面 contentView 读出 null', old.contentView, null);
  assert('销毁的页面写一个视图抛 InvalidStateError',
         thrown(() => { old.contentView = new TextView(); }), 'InvalidStateError');
  assert('抛的是 DOMException', thrownDOMException(() => { old.contentView = new TextView(); }), true);
  const stray = new TextView();
  thrown(() => { old.contentView = stray; });
  assert('写不进去的视图还是自由的', stray.activity === null && stray.parent === null, true);
  assert('销毁的页面写 null 不抛', thrown(() => { old.contentView = null; }), '没抛');
  // @ts-expect-error undefined is not a view or null; the runtime takes it as null
  assert('销毁的页面写 undefined 不抛', thrown(() => { old.contentView = undefined; }), '没抛');
  assert('销毁的页面写不是视图的值照样抛 TypeError',
         thrown(() => { old.contentView = /** @type {any} */ ({}); }), 'TypeError');

  // ===== Events queued before destruction still reach the original object =====
  assert('按返回关掉时 stop 也来了', await until(() => stopSeen !== null, 5000), true);
  assert('stop 在 activitydestroy 之后才到', stopSeen?.afterDestroy, true);
  assert('stop 到的是同一个页面对象', stopSeen?.sameTarget, true);
  assert('stop 派发时 lifecycleState 已经是 destroyed', stopSeen?.state, 'destroyed');
  await until(() => animationResult !== '还没兑现', 5000);
  assert('跑着的 animate() 兑现 false', animationResult, false);
  await until(() => loadResult !== '还没兑现', 5000);
  assert('关页面时没加载完的 loadURL() 拒绝 AbortError', loadResult, '拒绝了：AbortError');
  await until(() => fileLoadResult !== '还没兑现', 5000);
  assert('关页面时没加载完的 loadFile() 拒绝 AbortError', fileLoadResult, '拒绝了：AbortError');
  tree.removeView(pendingFileWeb);
  tree.removeView(pendingWeb);
  await application.fileSystem.remove(slowFilePath);
  await until(() => loopLog.length >= 2, 5000);
  assert('关页面时还在播的 ObjectAnimator 被取消（cancel、end）', loopLog.join(','), 'cancel,end');

  // ===== The destroyed activity: every member (after waiting a bit more, when the native side has
  // let go) =====
  await sleep(200);
  assert('销毁的页面 lifecycleState 是 destroyed', old.lifecycleState, 'destroyed');
  assert('销毁的页面 windowInsets 是 null', old.windowInsets, null);
  const lastConfig = old.configuration;
  assert('销毁的页面 configuration 还是 Configuration', lastConfig instanceof Configuration, true);
  assert('读出来的 configuration 有字段', fieldsOf(lastConfig).includes('"density"'), true);
  assert('销毁的页面 configuration 是销毁那一刻的值', fieldsOf(lastConfig), seen.configuration);
  assert('销毁的页面 configuration 每次读是新的一份', old.configuration !== lastConfig, true);
  const lastTouch = old.viewConfiguration;
  assert('销毁的页面 viewConfiguration 还是 ViewConfiguration', lastTouch instanceof ViewConfiguration, true);
  assert('读出来的 viewConfiguration 有字段', fieldsOf(lastTouch).includes('"touchSlop"'), true);
  assert('销毁的页面 viewConfiguration 是销毁那一刻的值', fieldsOf(lastTouch), seen.viewConfiguration);
  assert('销毁的页面 viewConfiguration 每次读是新的一份', old.viewConfiguration !== lastTouch, true);
  assert('销毁的页面 handlesBack 读回最后写进去的', old.handlesBack, false);
  assert('销毁的页面 handlesBack 照样能写', thrown(() => { old.handlesBack = true; }), '没抛');
  assert('写进去的读得回来', old.handlesBack, true);
  const oldAny = /** @type {any} */ (old);
  assert('销毁的页面 softInputAdjust 读回最后写进去的', oldAny.softInputAdjust, 'resize');
  assert('销毁的页面 softInputAdjust 照样能写', thrown(() => { oldAny.softInputAdjust = 'pan'; }), '没抛');
  assert('销毁的页面 softInputAdjust 写进去的读得回来', oldAny.softInputAdjust, 'pan');
  let lateEvents = 0;
  const countLate = () => { lateEvents++; };
  assert('销毁的页面再订 resume 不抛', thrown(() => old.addEventListener('resume', countLate)), '没抛');
  assert('销毁的页面再订 windowinsetschange 不抛',
         thrown(() => old.addEventListener('windowinsetschange', countLate)), '没抛');
  assert('销毁的页面再订 windowinsetsanimationprogress 不抛',
         thrown(() => old.addEventListener('windowinsetsanimationprogress', countLate)), '没抛');
  assert('销毁的页面再订 configurationchange 不抛',
         thrown(() => old.addEventListener('configurationchange', countLate)), '没抛');
  let custom = 0;
  old.addEventListener('nacre-custom', () => { custom++; });
  old.dispatchEvent(new Event('nacre-custom'));
  assert('销毁的页面上 JS 自己派发的事件照样派发', custom, 1);
  assert('销毁的页面拿掉监听器不抛', thrown(() => old.removeEventListener('configurationchange', countLate)), '没抛');

  // ===== While there is no activity: the runtime keeps running =====
  const before = performance.now();
  await sleep(1000);
  assert('没有页面时定时器照常到期', performance.now() - before >= 1000, true);
  assert('这时 application.activities 还是空的', application.activities.length, 0);

  // ===== Open again: a new activity in the same process =====
  const atCreate = nextApplicationEvent('activitycreate', 15000, (e) => ({
    activity: e.activity,
    onlyItListed: application.activities.length === 1 && application.activities[0] === e.activity,
    contentView: e.activity.contentView,
  }));
  console.log('[acceptance] relaunch');
  const created = await atCreate;
  assert('再打开之后 15 秒内收到了新的 activitycreate', created !== null, true);
  if (created === null) return;
  const fresh = created.activity;
  assert('新页面不是原来那个', fresh !== old, true);
  assert('派发时 application.activities 里只有新页面', created.onlyItListed, true);
  assert('新页面一开始 contentView 是 null', created.contentView, null);
  ctx.activity = fresh;

  // ===== The old activity is gone from Java: JS still holds the destroyed activity, the old tree
  // and the view that keeps its old stand-in =====
  // The whole process pauses for a few seconds during the heap dump: wait for the two network steps
  // to finish first, so their timing assertions are not disturbed
  if (ctx.networkDone !== undefined) await ctx.networkDone;
  const heap = await heapCount('nacre.runtime.NacreActivity');
  if ('error' in heap) {
    assert('拍得到 Java 的堆', heap.error, '没出错');
  } else if (heap.count === null) {
    console.log('  ! 页面关了再开：Release 的包拍不了 Java 的堆，旧页面放没放掉没数（Debug 上数）');
  } else {
    assert('JS 拿着销毁的页面、它上面挂过的视图和动过那些视图的 ObjectAnimator，Java 里的页面只剩现在有的',
           heap.count, application.activities.length);
  }
  assert('这时 JS 还拿着旧页面和留着旧替身的视图', old !== fresh && leftover.activity === null, true);
  assert('这时 JS 还拿着那三个 ObjectAnimator，target 读回的还是那个视图',
         [played, posed, looping].every((a) => a.target === moved), true);

  // ===== Put the tree from the old activity into the new one =====
  fresh.contentView = tree;
  assert('旧页面上的树挂到了新页面', tree.activity, fresh);
  assert('它的子视图也挂到了新页面', inner.activity, fresh);
  console.log('[acceptance] tap 旧页面上的字');
  assert('在新页面上点得到旧页面上的字（挂在旧页面时加的监听器）', await untilClicked(innerClicks, 1, 15000), true);

  // Play the finished ObjectAnimator again on the new activity: when it starts it resets its target
  // for the new activity and changes the view on the new activity
  moved.translationX = 0;
  playedEnds = 0;
  played.start();
  assert('播过的 ObjectAnimator 在新页面上再播一次，跑完了', await until(() => playedEnds === 1, 5000), true);
  assert('再播一次改的是新页面上的视图：JS 里是终点', moved.translationX, 8);

  // The view that still kept the old activity's stand-in when detached: drop the old stand-in and
  // rebuild on the new activity
  tree.addView(leftover);
  assert('留着旧替身的视图挂到了新页面', leftover.activity, fresh);
  console.log('[acceptance] tap 留着替身的字');
  assert('留着旧替身的视图在新页面上重建了，点得到', await untilClicked(leftoverClicks, 1, 15000), true);
  assert('销毁的页面上后来订的事件一个都没来', lateEvents, 0);
}
