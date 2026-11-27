// The first vertical slice: JS gets the activity, builds a layout, puts in two pieces of text, and
// receives the event when the text is tapped.
// What it watches: how the activity is handed to JS (activitycreate), that views are free when
// created (no activity passed in), that listeners added while free are installed on the native side
// once attached, and that things on screen are not lost even without a variable referencing them.
//
// The tap is done by the acceptance script: this logs "[acceptance] tap <text on the view>", and
// android/scripts/run-device.sh, on seeing it, finds the view with uiautomator and taps it with
// adb.

import { assert } from '../support.js';

/** @param {string} text */
function requestTap(text) {
  console.log('[acceptance] tap ' + text);
}

/**
 * Waits for a click on a view, for at most ms milliseconds. true if it came
 * @param {EventTarget} target
 * @param {number} ms
 * @returns {Promise<boolean>}
 */
function nextClick(target, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      target.removeEventListener('click', onClick);
      resolve(false);
    }, ms);
    function onClick() {
      clearTimeout(timer);
      target.removeEventListener('click', onClick);
      resolve(true);
    }
    target.addEventListener('click', onClick);
  });
}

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
 * The content set in the activitycreate listener; the vertical slice step checks whether it got
 * attached
 * @type {View | null}
 */
let firstContent = null;

// Called synchronously in the activitycreate listener (still inside the activity's onCreate)
/** @param {ActivityEvent} e */
export function onActivityCreate(e) {
  const activity = e.activity;
  assert('activitycreate 是 ActivityEvent', e instanceof ActivityEvent && e.constructor === ActivityEvent, true);
  assert('activitycreate 不可取消', e.cancelable, false);
  assert('activitycreate 的 target 是 application', e.target === application, true);
  assert('e.activity 是 Activity', activity instanceof Activity, true);
  assert('派发时页面已经在 application.activities 里',
         application.activities.length === 1 && application.activities[0] === activity, true);
  // The window is not attached yet (the system has not dispatched window insets), so content set
  // here makes it in time for the first frame
  assert('activitycreate 时窗口还没挂上（windowInsets 是 null）', activity.windowInsets, null);
  assert('新页面的 contentView 是 null', activity.contentView, null);
  const first = new TextView();
  first.text = '第一帧的字';
  activity.contentView = first;
  firstContent = first;
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepSlice(ctx) {
  const activity = /** @type {Activity} */ (ctx.activity);
  console.log('  --- 竖切：页面、布局、文字、点击 ---');

  // ===== The activity =====
  assert('activitycreate 里设的内容挂上了', firstContent !== null && firstContent.activity === activity, true);
  assert('activitycreate 里设的内容就是 contentView', activity.contentView === firstContent, true);
  const list = application.activities;
  assert('application.activities 是冻结的', Object.isFrozen(list), true);
  assert('application.activities 没变时读两次是同一个数组', application.activities === list, true);
  assert('application.activities 里只有这一个页面', list.length === 1 && list[0] === activity, true);
  assert('application.activities 不能写',
         thrown(() => { /** @type {any} */ (application).activities = []; }), 'TypeError');
  assert('application 上没有 activity 了', 'activity' in application, false);
  assert('application 是 EventTarget', application instanceof EventTarget, true);
  assert('Activity 是 EventTarget', activity instanceof EventTarget, true);

  // ===== ActivityEvent =====
  const made = new ActivityEvent('x', { activity });
  assert('new ActivityEvent 带页面能建', made.activity === activity, true);
  assert('ActivityEvent 的 activity 只读',
         thrown(() => { /** @type {any} */ (made).activity = null; }), 'TypeError');
  assert('new ActivityEvent 不给页面抛 TypeError',
         thrown(() => new ActivityEvent('x', /** @type {any} */ ({}))), 'TypeError');
  assert('new ActivityEvent 的 activity 不是页面抛 TypeError',
         thrown(() => new ActivityEvent('x', /** @type {any} */ ({ activity: {} }))), 'TypeError');

  // ===== Explicitly unsupported =====
  assert('new Activity() 抛 TypeError', thrown(() => new /** @type {any} */ (Activity)()), 'TypeError');
  assert('new ViewGroup() 抛 TypeError', thrown(() => new /** @type {any} */ (ViewGroup)()), 'TypeError');
  // Views do not take an activity, so nothing here uses Context
  assert('没有 Context 这个全局名字', 'Context' in globalThis, false);
  // Button is a ready-made component (a TextView with the system theme's style) and is not bound:
  // any view can be tapped, and the App defines the style itself
  assert('没有 Button 这个全局名字', 'Button' in globalThis, false);
  assert('没有 setContentView 了', 'setContentView' in activity, false);
  // The behavior of extending native classes (inheritance in the JS layer) is tested in
  // inheritance.js, the tree and padding in tree.js

  // ===== Creating views and text: no activity passed in, free when created =====
  const plain = new View();
  assert('new View() 能建', plain instanceof View, true);
  assert('View 是 EventTarget', plain instanceof EventTarget, true);
  assert('新建的视图是自由的：activity 是 null', plain.activity, null);

  const layout = new LinearLayout();
  assert('LinearLayout 是 ViewGroup', layout instanceof ViewGroup, true);

  const label = new TextView();
  assert('新建的 TextView 文字是空串', label.text, '');
  label.text = '还没点';
  assert('text 写了读回来', label.text, '还没点');
  label.text = /** @type {any} */ (null);
  assert('text 写 null 得到空串', label.text, '');
  label.text = /** @type {any} */ (undefined);
  assert('text 写 undefined 得到空串', label.text, '');
  label.text = /** @type {any} */ (5);
  assert('text 写数字按 String() 转', label.text, '5');
  label.text = '带 emoji 😀 的字';
  assert('text 自由时读回写进去的', label.text, '带 emoji 😀 的字');
  label.text = '还没点';

  const button = new TextView();
  button.text = '点我';

  // ===== Building the tree: free views can already be assembled =====
  layout.orientation = 'vertical';
  // The content fills the screen and its top is covered by the status bar, so move it down a bit
  // (in dp)
  layout.paddingTop = 160;
  layout.addView(label);
  layout.addView(button);
  assert('搭好的树还是自由的', layout.activity === null && button.activity === null, true);

  // Listener added while free: recorded in JS and installed on the native side once attached
  let clicks = 0;
  button.addEventListener('click', (e) => {
    clicks++;
    label.text = '点到了 ' + clicks;
    assert('click 是普通的 Event', e.constructor === Event, true);
    assert('click 不可取消', e.cancelable, false);
    assert('click 的 target 是被点的视图（公开的那个对象）', e.target === button, true);
  });

  activity.contentView = layout;
  assert('挂上之后 contentView 是它', activity.contentView === layout, true);
  assert('挂上之后整棵树的 activity 是这个页面',
         layout.activity === activity && label.activity === activity && button.activity === activity, true);
  assert('换掉的内容拿下来了', firstContent !== null && firstContent.activity === null, true);
  assert('挂上之后文字读回来不变', label.text, '还没点');

  // ===== The first tap =====
  const first = nextClick(button, 15000);
  requestTap('点我');
  assert('自由时加的监听器，挂上之后点一下收得到', await first, true);
  assert('监听器改的文字读得回来', label.text, '点到了 1');

  // ===== Ownership: a view without a variable referencing it keeps its wrapper and listener =====
  // The third child view is only in the tree; JS keeps no variable for it. Its wrapper gets a
  // marker and a listener.
  // The listener is added while it is still free and is installed on the native side when it is
  // added to the attached layout
  (() => {
    const kept = new TextView();
    kept.text = '再点我';
    /** @type {any} */ (kept).marker = '还在';
    kept.addEventListener('click', () => { /** @type {any} */ (kept).clicked = true; });
    layout.addView(kept);
  })();
  // Control group: a view with no owner at all. Only when it has been collected do we know this GC
  // round really ran
  let control = new WeakRef(new TextView());
  for (let round = 0; round < 6 && control.deref() !== undefined; round++) {
    let junk = [];
    for (let i = 0; i < 200000; i++) junk.push({ i, s: 'x' + i });
    junk = [];
    await sleep(50);
  }
  if (control.deref() !== undefined) {
    console.log('  ! 所有权：对照组没被回收，这一轮 GC 没跑到，下面两条不算数');
  }
  const kept = /** @type {any} */ (layout.children[2]);
  assert('没有变量引用的子视图，包装上的记号还在', kept !== undefined && kept.marker, '还在');
  const second = nextClick(kept, 15000);
  requestTap('再点我');
  assert('它的监听器也还在：点了收得到', await second, true);
  assert('监听器里改的状态读得回来', kept.clicked, true);
}
