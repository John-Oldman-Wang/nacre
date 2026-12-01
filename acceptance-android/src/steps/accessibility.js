// Accessibility: the screen reader (TalkBack) state on View, and application.accessibilityManager
// (AccessibilityManager).
//
// Following the general rules for binding classes: everything here on View is state, JS is the
// source of truth, what is written is what is read back, it can be written while free and is set on
// the native side only when attached. Strings are nullable (null and undefined both become null); a
// misspelled enum name logs a warning and leaves the value unchanged; for the three that point to
// another view (labelFor, accessibilityTraversalBefore / After), writing something that is not a
// view throws TypeError and leaves the value unchanged. accessibilityDataSensitive only exists from
// Android 14; on older systems View has no such property.
//
// Whether the native side really got the values is checked with /ui on the test server on the Mac
// (the screen reader tree from uiautomator dump): the names the screen reader reads, the subtrees
// it skips. What the screen reader actually speaks is not verified.
//
// AccessibilityManager: whether the screen reader is on (isTouchExplorationEnabled), whether any
// accessibility service is on (isEnabled) and their change events are verified by really turning
// TalkBack on and off once with the runner's "talkback on / off" (this changes the phone's
// settings, restored when the script exits). That part is the separate stepAccessibilityTalkBack,
// at the very end of the suite: every time TalkBack is turned on, two or three seconds later it
// shows its tutorial screen over the App, and the App goes to the background (measured, TalkBack
// 17). The App layer step requires the activity to stay in the foreground from the moment it was
// created.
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
 * Asks the test server on the Mac to dump the screen structure once (/ui in
 * acceptance/scripts/test-server.mjs).
 * compressed means only the nodes the screen reader can see (uiautomator dump --compressed). null
 * on error, with the reason logged
 * @param {boolean} compressed
 * @returns {Promise<{ text: string, contentDesc: string, className: string }[] | null>}
 */
async function uiNodes(compressed) {
  try {
    const res = await fetch(TEST_SERVER_ORIGIN + '/ui?compressed=' + (compressed ? 1 : 0));
    const body = await res.json();
    if (!res.ok) {
      console.log('  （/ui ' + res.status + ': ' + body.error + '）');
      return null;
    }
    return body.nodes;
  } catch (err) {
    console.log('  （/ui 出错：' + (err instanceof Error ? err.message : String(err)) + '）');
    return null;
  }
}

/**
 * Whether the screen reader tree has a node showing text; null if the dump failed
 * @param {{ text: string }[] | null} nodes
 * @param {string} text
 */
const hasText = (nodes, text) => nodes === null ? null : nodes.some((n) => n.text === text);
/**
 * Whether the screen reader tree has a node named desc
 * @param {{ contentDesc: string }[] | null} nodes
 * @param {string} desc
 */
const hasDesc = (nodes, desc) => nodes === null ? null : nodes.some((n) => n.contentDesc === desc);
/**
 * How many nodes of a class the screen reader tree has
 * @param {{ className: string }[] | null} nodes
 * @param {string} cls
 */
const countOf = (nodes, cls) => nodes === null ? null : nodes.filter((n) => n.className === cls).length;

/**
 * Native notifications are dispatched on the next turn; let the UI lay out and draw before the dump
 */
const settle = () => sleep(300);

/** @param {import("../main.js").StepContext} ctx */
export async function stepAccessibility(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  console.log('  --- 无障碍 ---');

  // ===== Free views: defaults =====
  /** @type {any} */
  const plain = new View();
  assert('contentDescription 默认 null', plain.contentDescription, null);
  assert('stateDescription 默认 null', plain.stateDescription, null);
  assert('tooltipText 默认 null', plain.tooltipText, null);
  assert('accessibilityPaneTitle 默认 null', plain.accessibilityPaneTitle, null);
  assert('isAccessibilityHeading 默认 false', plain.isAccessibilityHeading, false);
  assert('isScreenReaderFocusable 默认 false', plain.isScreenReaderFocusable, false);
  assert('View 的 importantForAccessibility 默认 auto', plain.importantForAccessibility, 'auto');
  assert('accessibilityLiveRegion 默认 none', plain.accessibilityLiveRegion, 'none');
  assert('labelFor 默认 null', plain.labelFor, null);
  assert('accessibilityTraversalBefore 默认 null', plain.accessibilityTraversalBefore, null);
  assert('accessibilityTraversalAfter 默认 null', plain.accessibilityTraversalAfter, null);

  // The native defaults of each class when created (measured): the TextView family changes AUTO to
  // YES in its constructor, and so does RecyclerView
  /** @type {any} */
  const g = globalThis;
  assert('TextView 的 importantForAccessibility 默认 yes（实测）', new TextView().importantForAccessibility, 'yes');
  assert('EditText 的 importantForAccessibility 默认 yes（实测）', new g.EditText().importantForAccessibility, 'yes');
  assert('LinearLayout 的 importantForAccessibility 默认 auto', new LinearLayout().importantForAccessibility, 'auto');
  assert('ImageView 的 importantForAccessibility 默认 auto', new g.ImageView().importantForAccessibility, 'auto');
  assert('ScrollView 的 importantForAccessibility 默认 auto', new g.ScrollView().importantForAccessibility, 'auto');
  assert('HorizontalScrollView 的 importantForAccessibility 默认 auto', new g.HorizontalScrollView().importantForAccessibility, 'auto');
  assert('FrameLayout 的 importantForAccessibility 默认 auto', new g.FrameLayout().importantForAccessibility, 'auto');
  assert('ConstraintLayout 的 importantForAccessibility 默认 auto', new g.ConstraintLayout().importantForAccessibility, 'auto');
  assert('RecyclerView 的 importantForAccessibility 默认 yes（实测）', new g.RecyclerView().importantForAccessibility, 'yes');

  // ===== Read and write: strings (nullable) =====
  /** @type {any} */
  const v = new View();
  v.contentDescription = '刷新余额';
  assert('contentDescription 写什么读什么', v.contentDescription, '刷新余额');
  v.contentDescription = 5;
  assert('contentDescription 写数字转成字符串', v.contentDescription, '5');
  v.contentDescription = '';
  assert('contentDescription 写空串还是空串', v.contentDescription, '');
  v.contentDescription = undefined;
  assert('contentDescription 写 undefined 是 null', v.contentDescription, null);
  v.stateDescription = '已开启';
  assert('stateDescription 写什么读什么', v.stateDescription, '已开启');
  v.stateDescription = null;
  assert('stateDescription 写 null 是 null', v.stateDescription, null);
  v.tooltipText = '刷新';
  assert('tooltipText 写什么读什么', v.tooltipText, '刷新');
  v.accessibilityPaneTitle = '确认';
  assert('accessibilityPaneTitle 写什么读什么', v.accessibilityPaneTitle, '确认');
  v.accessibilityPaneTitle = null;
  assert('accessibilityPaneTitle 写 null 是 null', v.accessibilityPaneTitle, null);

  // ===== Read and write: booleans =====
  v.isAccessibilityHeading = 1;
  assert('isAccessibilityHeading 写 1 是 true', v.isAccessibilityHeading, true);
  v.isAccessibilityHeading = 'false';
  assert('isAccessibilityHeading 写 \'false\' 是 true（照 Web IDL）', v.isAccessibilityHeading, true);
  v.isAccessibilityHeading = 0;
  assert('isAccessibilityHeading 写 0 是 false', v.isAccessibilityHeading, false);
  v.isScreenReaderFocusable = true;
  assert('isScreenReaderFocusable 写什么读什么', v.isScreenReaderFocusable, true);

  // ===== Read and write: enums =====
  v.importantForAccessibility = 'noHideDescendants';
  assert('importantForAccessibility 写什么读什么', v.importantForAccessibility, 'noHideDescendants');
  assert('importantForAccessibility 写错打警告',
         warnings(() => { v.importantForAccessibility = 'hidden'; }),
         '[Nacre] importantForAccessibility has no value "hidden"; expected one of: auto / yes / no / noHideDescendants, ignored');
  assert('importantForAccessibility 写错值不变', v.importantForAccessibility, 'noHideDescendants');
  v.accessibilityLiveRegion = 'polite';
  assert('accessibilityLiveRegion 写什么读什么', v.accessibilityLiveRegion, 'polite');
  assert('accessibilityLiveRegion 写错打警告',
         warnings(() => { v.accessibilityLiveRegion = 'off'; }),
         '[Nacre] accessibilityLiveRegion has no value "off"; expected one of: none / polite / assertive, ignored');
  assert('accessibilityLiveRegion 写错值不变', v.accessibilityLiveRegion, 'polite');

  // Only from Android 14 (the Pixel 6 runs Android 17)
  assert('View 上有 accessibilityDataSensitive（Android 14 起）', 'accessibilityDataSensitive' in View.prototype, true);
  if ('accessibilityDataSensitive' in View.prototype) {
    assert('accessibilityDataSensitive 默认 auto', plain.accessibilityDataSensitive, 'auto');
    v.accessibilityDataSensitive = 'yes';
    assert('accessibilityDataSensitive 写什么读什么', v.accessibilityDataSensitive, 'yes');
    assert('accessibilityDataSensitive 写错打警告',
           warnings(() => { v.accessibilityDataSensitive = 'secret'; }),
           '[Nacre] accessibilityDataSensitive has no value "secret"; expected one of: auto / yes / no, ignored');
    assert('accessibilityDataSensitive 写错值不变', v.accessibilityDataSensitive, 'yes');
  }

  // ===== Read and write: pointing to another view =====
  /** @type {any} */
  const caption = new TextView();
  /** @type {any} */
  const field = new g.EditText();
  caption.labelFor = field;
  assert('labelFor 读回的是同一个视图', caption.labelFor === field, true);
  assert('labelFor 写字符串抛 TypeError', thrown(() => { caption.labelFor = 'field'; }), 'TypeError');
  assert('labelFor 写普通对象抛 TypeError', thrown(() => { caption.labelFor = {}; }), 'TypeError');
  assert('labelFor 写错值不变', caption.labelFor === field, true);
  caption.labelFor = undefined;
  assert('labelFor 写 undefined 是 null', caption.labelFor, null);
  v.accessibilityTraversalBefore = field;
  assert('accessibilityTraversalBefore 读回的是同一个视图', v.accessibilityTraversalBefore === field, true);
  v.accessibilityTraversalAfter = caption;
  assert('accessibilityTraversalAfter 读回的是同一个视图', v.accessibilityTraversalAfter === caption, true);
  v.accessibilityTraversalAfter = null;
  assert('accessibilityTraversalAfter 写 null 是 null', v.accessibilityTraversalAfter, null);
  assert('accessibilityTraversalBefore 写数字抛 TypeError', thrown(() => { v.accessibilityTraversalBefore = 3; }), 'TypeError');

  // ===== AccessibilityManager =====
  /** @type {any} */
  const app = application;
  assert('有 AccessibilityManager 这个类', typeof g.AccessibilityManager, 'function');
  if (typeof g.AccessibilityManager !== 'function') return;
  const am = app.accessibilityManager;
  assert('application.accessibilityManager 是 AccessibilityManager', am instanceof g.AccessibilityManager, true);
  assert('AccessibilityManager 继承 EventTarget', am instanceof EventTarget, true);
  assert('每次读到的是同一个对象', app.accessibilityManager === am, true);
  assert('new AccessibilityManager() 抛 TypeError', thrown(() => new g.AccessibilityManager()), 'TypeError');
  assert('isEnabled 是布尔', typeof am.isEnabled, 'boolean');
  assert('开始时 TalkBack 没开：isTouchExplorationEnabled 是 false', am.isTouchExplorationEnabled, false);

  // When the user has not adjusted "Time to take action" in the accessibility settings, the value
  // comes back as given (milliseconds)
  assert('getRecommendedTimeoutMillis：没调过设置时原样返回', am.getRecommendedTimeoutMillis(3000, ['text']), 3000);
  assert('getRecommendedTimeoutMillis：内容可以是空数组', am.getRecommendedTimeoutMillis(3000, []), 3000);
  assert('getRecommendedTimeoutMillis：三种内容一起', am.getRecommendedTimeoutMillis(4000, ['icons', 'text', 'controls']), 4000);
  assert('getRecommendedTimeoutMillis：时长照 Web IDL 转成整数', am.getRecommendedTimeoutMillis('2500.9', ['controls']), 2500);
  assert('getRecommendedTimeoutMillis：时长不是数抛 TypeError', thrown(() => am.getRecommendedTimeoutMillis(NaN, ['text'])), 'TypeError');
  assert('getRecommendedTimeoutMillis：时长是负的抛 RangeError', thrown(() => am.getRecommendedTimeoutMillis(-1, ['text'])), 'RangeError');
  assert('getRecommendedTimeoutMillis：时长超过 2^31-1 抛 RangeError', thrown(() => am.getRecommendedTimeoutMillis(2 ** 31, ['text'])), 'RangeError');
  assert('getRecommendedTimeoutMillis：内容名字写错抛 TypeError', thrown(() => am.getRecommendedTimeoutMillis(3000, ['images'])), 'TypeError');
  assert('getRecommendedTimeoutMillis：内容不是数组抛 TypeError', thrown(() => am.getRecommendedTimeoutMillis(3000, 'text')), 'TypeError');
  assert('getRecommendedTimeoutMillis：少了内容抛 TypeError', thrown(() => am.getRecommendedTimeoutMillis(3000)), 'TypeError');
  /** @type {string} */
  let message = '';
  try {
    am.getRecommendedTimeoutMillis(3000, ['images']);
  } catch (err) {
    message = err instanceof Error ? err.message : String(err);
  }
  assert('getRecommendedTimeoutMillis：写错时列出全部名字', message,
         'getRecommendedTimeoutMillis has no value "images"; expected one of: icons / text / controls');
  // Does nothing when nothing is being spoken (Java throws IllegalStateException when no
  // accessibility service is on)
  assert('interrupt()：没开读屏时不抛', thrown(() => am.interrupt()), '没抛');

  // ===== Attached: the native side really got the values (look at the screen reader tree) =====
  const root = new LinearLayout();
  root.orientation = 'vertical';
  /** @type {any} */
  const icon = new View();
  icon.layout = { width: 48, height: 48 };
  icon.contentDescription = '刷新余额';
  /** @type {any} */
  const heading = new TextView();
  heading.text = '我的账户';
  heading.isAccessibilityHeading = true;
  /** @type {any} */
  const label = new TextView();
  label.text = '用户名';
  /** @type {any} */
  const input = new g.EditText();
  label.labelFor = input;
  heading.accessibilityTraversalBefore = label;
  // The overlay case: the screen reader skips the content behind it, and the overlay has a title
  const behind = new LinearLayout();
  /** @type {any} */
  const behindText = new TextView();
  behindText.text = '后面的内容';
  behind.addView(behindText);
  /** @type {any} */
  const overlay = new LinearLayout();
  overlay.accessibilityPaneTitle = '确认';
  overlay.accessibilityLiveRegion = 'polite';
  /** @type {any} */
  const overlayText = new TextView();
  overlayText.text = '浮层里的内容';
  overlayText.stateDescription = '已开启';
  overlayText.tooltipText = '提示';
  overlay.addView(overlayText);
  for (const child of [icon, heading, label, input, behind, overlay]) root.addView(child);

  assert('挂上时设到原生没有警告', warnings(() => { activity.contentView = root; }), '');
  await settle();
  let nodes = await uiNodes(true);
  assert('读屏树：自由时写的 contentDescription 挂上时设上了', hasDesc(nodes, '刷新余额'), true);
  assert('读屏树：后面的内容读屏看得到', hasText(nodes, '后面的内容'), true);
  assert('读屏树：浮层里的内容读屏看得到', hasText(nodes, '浮层里的内容'), true);
  const viewsWithDesc = countOf(nodes, 'android.view.View');

  // Written while attached: set on the native side right away
  assert('挂着时写 importantForAccessibility 没有警告',
         warnings(() => { behind.importantForAccessibility = 'noHideDescendants'; }), '');
  await settle();
  nodes = await uiNodes(true);
  assert('读屏树：noHideDescendants 之后后面的内容读屏看不到', hasText(nodes, '后面的内容'), false);
  assert('读屏树：浮层里的内容还在', hasText(nodes, '浮层里的内容'), true);
  behind.importantForAccessibility = 'auto';
  await settle();
  nodes = await uiNodes(true);
  assert('读屏树：改回 auto 后面的内容又看得到', hasText(nodes, '后面的内容'), true);

  // When Java gets a name it also changes AUTO to YES; the runtime restores the JS value, so after
  // the name is cleared the screen reader no longer stops on this empty view
  icon.contentDescription = null;
  await settle();
  nodes = await uiNodes(true);
  assert('读屏树：名字清掉了', hasDesc(nodes, '刷新余额'), false);
  assert('读屏树：清掉名字的空视图读屏不再停（Java 顺手改的 YES 改回了 auto）',
         viewsWithDesc === null || nodes === null ? null : countOf(nodes, 'android.view.View'),
         viewsWithDesc === null ? null : viewsWithDesc - 1);
  icon.contentDescription = '刷新余额';
  await settle();
  nodes = await uiNodes(true);
  assert('读屏树：挂着时写的名字也设上了', hasDesc(nodes, '刷新余额'), true);

  // Write the rest of the state while attached: all of it gets set (what is spoken is not verified)
  assert('挂着时写其余的状态没有警告、没有抛', warnings(() => {
    heading.isAccessibilityHeading = false;
    heading.isScreenReaderFocusable = true;
    overlay.accessibilityPaneTitle = '再确认';
    overlay.accessibilityLiveRegion = 'assertive';
    overlayText.stateDescription = null;
    overlayText.tooltipText = null;
    label.labelFor = null;
    label.labelFor = input;
    heading.accessibilityTraversalBefore = null;
    heading.accessibilityTraversalAfter = icon;
    // Pointing to a view that is still free: the screen reader cannot find it until it is attached,
    // no error
    heading.accessibilityTraversalBefore = new View();
    if ('accessibilityDataSensitive' in View.prototype) input.accessibilityDataSensitive = 'yes';
  }), '');

  // Detach and put back: all the state written so far is set again
  activity.contentView = null;
  icon.contentDescription = '刷新';
  assert('放回去时重设没有警告', warnings(() => { activity.contentView = root; }), '');
  await settle();
  nodes = await uiNodes(true);
  assert('读屏树：拿下来时写的名字放回去时设上了', hasDesc(nodes, '刷新'), true);

  activity.contentView = null;
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepAccessibilityTalkBack(ctx) {
  const { assert } = ctx;
  console.log('  --- 无障碍：开关读屏 ---');
  /** @type {any} */
  const am = /** @type {any} */ (application).accessibilityManager;
  if (am === undefined) {
    assert('有 application.accessibilityManager', false, true);
    return;
  }

  // ===== Screen reader switch: really turn TalkBack on once =====
  let explorationChanges = 0;
  let enabledChanges = 0;
  const onExploration = () => { explorationChanges++; };
  const onEnabled = () => { enabledChanges++; };
  am.addEventListener('touchexplorationenabledchange', onExploration);
  am.addEventListener('enabledchange', onEnabled);
  request('talkback on');
  assert('开了 TalkBack：isTouchExplorationEnabled 变成 true', await waitFor(() => am.isTouchExplorationEnabled === true, 10000), true);
  assert('开了 TalkBack：来了 touchexplorationenabledchange', await waitFor(() => explorationChanges >= 1, 2000), true);
  assert('开了 TalkBack：isEnabled 是 true', am.isEnabled, true);
  assert('interrupt()：开着读屏时不抛', thrown(() => am.interrupt()), '没抛');
  request('talkback off');
  assert('关了 TalkBack：isTouchExplorationEnabled 变回 false', await waitFor(() => am.isTouchExplorationEnabled === false, 10000), true);
  assert('关了 TalkBack：又来了一次 touchexplorationenabledchange', await waitFor(() => explorationChanges >= 2, 2000), true);
  assert('开关 TalkBack 期间来过 enabledchange', enabledChanges >= 1, true);
  am.removeEventListener('touchexplorationenabledchange', onExploration);
  am.removeEventListener('enabledchange', onEnabled);
  const before = explorationChanges;
  request('talkback on');
  await waitFor(() => am.isTouchExplorationEnabled === true, 10000);
  request('talkback off');
  await waitFor(() => am.isTouchExplorationEnabled === false, 10000);
  await settle();
  assert('拿掉监听器之后不再收到', explorationChanges, before);
}
