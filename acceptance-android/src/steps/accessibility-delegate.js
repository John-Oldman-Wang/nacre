// Accessibility, second part: what the screen reader takes from the fixed delegate the runtime puts
// on every view. The role (accessibilityRole, Web ARIA names), whether it can be checked and is
// (accessibilityChecked), the actions it offers (accessibilityActions: standard ones by name,
// custom ones by a name of your own plus a label), the accessibilityaction event (dispatched on
// the spot, cancelable), performAccessibilityAction (also dispatches the event, like a Web
// element's click()), and the screen reader's focus (isAccessibilityFocused, accessibilityfocus /
// accessibilityblur).
//
// Following the general rules for binding classes: role, checked and actions are state (JS is the
// source of truth, writable while free, set on native when attached); isAccessibilityFocused is a
// page value (null while free); performAccessibilityAction is an action (InvalidStateError while
// free). A misspelled name in a property logs a warning and leaves the value unchanged; a wrong
// shape throws TypeError.
//
// What the native side got is checked with /ui on the test server on the Mac (uiautomator dump):
// the class name the screen reader takes the role from, and checkable / checked. The actions on the
// native node (labels, custom actions in the screen reader's actions menu) and what the screen
// reader actually speaks are not verified here: uiautomator does not dump actions.
//
// The screen reader's focus only moves while TalkBack is on: that part is the separate
// stepAccessibilityDelegateTalkBack at the very end of the suite (turning TalkBack on pushes the App
// to the background, see accessibility.js).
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
 * The message of what was thrown; "没抛" (not thrown) if nothing was thrown
 * @param {() => unknown} fn
 */
function thrownMessage(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name + ': ' + err.message : String(err);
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
 * @typedef {{ text: string, contentDesc: string, className: string, checkable: boolean,
 *   checked: boolean }} UiNode
 */

/**
 * Asks the test server on the Mac to dump the screen structure once (/ui). By default the full
 * tree; compressed, only the nodes the screen reader sees (the system counts them as important).
 * null on error, with the reason logged
 * @param {boolean} [compressed]
 * @returns {Promise<UiNode[] | null>}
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
 * The node named desc; null if the dump failed, undefined if there is no such node
 * @param {UiNode[] | null} nodes @param {string} desc
 */
const nodeOf = (nodes, desc) => nodes === null ? null : nodes.find((n) => n.contentDesc === desc);
/**
 * The class name of the node named desc ('没有' if there is none; null if the dump failed)
 * @param {UiNode[] | null} nodes @param {string} desc
 */
function classOf(nodes, desc) {
  const n = nodeOf(nodes, desc);
  return n === null ? null : n === undefined ? '没有' : n.className;
}
/**
 * checkable / checked of the node named desc, as 'checkable,checked' ('没有' if there is none; null
 * if the dump failed)
 * @param {UiNode[] | null} nodes @param {string} desc
 */
function checkOf(nodes, desc) {
  const n = nodeOf(nodes, desc);
  return n === null ? null : n === undefined ? '没有' : n.checkable + ',' + n.checked;
}

/** Let native lay out and draw before the dump */
const settle = () => sleep(300);

// The role names (Web ARIA, plus four Android has that ARIA lacks) and the class name native gives
// the screen reader for each
const roleClasses = {
  none: 'android.view.View',
  button: 'android.widget.Button',
  togglebutton: 'android.widget.ToggleButton',
  checkbox: 'android.widget.CheckBox',
  radio: 'android.widget.RadioButton',
  switch: 'android.widget.Switch',
  img: 'android.widget.ImageView',
  textbox: 'android.widget.EditText',
  slider: 'android.widget.SeekBar',
  progressbar: 'android.widget.ProgressBar',
  combobox: 'android.widget.Spinner',
  spinbutton: 'android.widget.NumberPicker',
  list: 'android.widget.ListView',
  grid: 'android.widget.GridView',
  tablist: 'android.widget.TabWidget',
  pager: 'androidx.viewpager.widget.ViewPager',
  scrollview: 'android.widget.ScrollView',
  horizontalscrollview: 'android.widget.HorizontalScrollView',
};
const roleNames = Object.keys(roleClasses);

// The standard actions, in the order of the table (those that take arguments included, see
// accessibility-node.js); the last five came later
const actionNames = [
  'accessibilityFocus', 'clearAccessibilityFocus', 'clearFocus', 'clearSelection', 'click', 'collapse',
  'contextClick', 'copy', 'cut', 'dismiss', 'expand', 'focus', 'hideTooltip', 'imeEnter', 'longClick',
  'moveWindow', 'nextAtMovementGranularity', 'nextHtmlElement', 'pageDown', 'pageLeft', 'pageRight', 'pageUp',
  'paste', 'pressAndHold', 'previousAtMovementGranularity', 'previousHtmlElement', 'scrollBackward', 'scrollDown',
  'scrollForward', 'scrollLeft', 'scrollRight', 'scrollToPosition', 'scrollUp', 'select', 'setProgress',
  'setSelection', 'setText', 'showOnScreen', 'showTooltip',
];
/** @param {number} sdk */
function actionNamesOn(sdk) {
  return actionNames.concat(sdk >= 32 ? ['dragStart', 'dragDrop', 'dragCancel'] : [],
                            sdk >= 33 ? ['showTextSuggestions'] : [],
                            sdk >= 34 ? ['scrollInDirection'] : []);
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepAccessibilityDelegate(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  const sdk = Build.VERSION.SDK_INT;
  console.log('  --- 无障碍：角色、勾选、操作 ---');

  // ===== Free views: defaults =====
  const plain = new View();
  assert('accessibilityRole 默认 null', plain.accessibilityRole, null);
  assert('TextView 的 accessibilityRole 也默认 null', new TextView().accessibilityRole, null);
  assert('accessibilityChecked 默认 null', plain.accessibilityChecked, null);
  assert('accessibilityActions 默认空数组', plain.accessibilityActions.length, 0);
  assert('accessibilityActions 默认值是冻结的', Object.isFrozen(plain.accessibilityActions), true);
  assert('自由时 isAccessibilityFocused 是 null', plain.isAccessibilityFocused, null);

  // ===== accessibilityRole =====
  const v = new View();
  v.accessibilityRole = 'button';
  assert('accessibilityRole 写什么读什么', v.accessibilityRole, 'button');
  v.accessibilityRole = null;
  assert('accessibilityRole 写 null 是 null', v.accessibilityRole, null);
  v.accessibilityRole = 'checkbox';
  v.accessibilityRole = /** @type {any} */ (undefined);
  assert('accessibilityRole 写 undefined 是 null', v.accessibilityRole, null);
  assert('18 个角色名都收、都没有警告',
         warnings(() => { for (const name of roleNames) v.accessibilityRole = /** @type {AccessibilityRole} */ (name); }), '');
  assert('最后写的角色读回来', v.accessibilityRole, 'horizontalscrollview');
  v.accessibilityRole = 'button';
  assert('accessibilityRole 写错打警告，列出全部名字',
         warnings(() => { v.accessibilityRole = /** @type {any} */ ('buton'); }),
         '[Nacre] accessibilityRole has no value "buton"; expected one of: ' + roleNames.join(' / ') + ', ignored');
  assert('accessibilityRole 写错值不变', v.accessibilityRole, 'button');
  assert('不收 TalkBack 的叫法 checkBox',
         warnings(() => { v.accessibilityRole = /** @type {any} */ ('checkBox'); }).startsWith('[Nacre] accessibilityRole has no value "checkBox"'), true);
  assert('不收要角色描述的 tab', warnings(() => { v.accessibilityRole = /** @type {any} */ ('tab'); }) !== '', true);
  assert('不收 link', warnings(() => { v.accessibilityRole = /** @type {any} */ ('link'); }) !== '', true);
  assert('不收 heading（用 isAccessibilityHeading）', warnings(() => { v.accessibilityRole = /** @type {any} */ ('heading'); }) !== '', true);
  assert('写错几次之后值还是 button', v.accessibilityRole, 'button');

  // ===== accessibilityChecked =====
  const c = new View();
  c.accessibilityChecked = true;
  assert('accessibilityChecked 写 true 读 true', c.accessibilityChecked, true);
  c.accessibilityChecked = false;
  assert('accessibilityChecked 写 false 读 false', c.accessibilityChecked, false);
  c.accessibilityChecked = null;
  assert('accessibilityChecked 写 null 是 null', c.accessibilityChecked, null);
  c.accessibilityChecked = true;
  c.accessibilityChecked = /** @type {any} */ (undefined);
  assert('accessibilityChecked 写 undefined 是 null', c.accessibilityChecked, null);
  c.accessibilityChecked = /** @type {any} */ (1);
  assert('accessibilityChecked 写 1 按真假值得到 true', c.accessibilityChecked, true);
  c.accessibilityChecked = /** @type {any} */ (0);
  assert('accessibilityChecked 写 0 得到 false', c.accessibilityChecked, false);
  if (sdk >= 36) {
    assert('accessibilityChecked 写 partial 没有警告', warnings(() => { c.accessibilityChecked = 'partial'; }), '');
    assert('accessibilityChecked 写 partial 读 partial', c.accessibilityChecked, 'partial');
  } else {
    c.accessibilityChecked = false;
    assert('Android 16 以前写 partial 打警告',
           warnings(() => { c.accessibilityChecked = 'partial'; }),
           '[Nacre] accessibilityChecked: "partial" needs Android 16 or later, ignored');
    assert('Android 16 以前写 partial 值不变', c.accessibilityChecked, false);
  }
  c.accessibilityChecked = true;
  assert('accessibilityChecked 写别的字符串打警告',
         warnings(() => { c.accessibilityChecked = /** @type {any} */ ('mixed'); }),
         '[Nacre] accessibilityChecked: expected true, false, "partial" or null, got "mixed", ignored');
  assert('accessibilityChecked 写 "true" 这样的字符串也打警告',
         warnings(() => { c.accessibilityChecked = /** @type {any} */ ('true'); }) !== '', true);
  assert('accessibilityChecked 写错值不变', c.accessibilityChecked, true);

  // ===== accessibilityActions =====
  const a = new View();
  const source = [
    { action: 'longClick', label: '显示菜单' },
    { action: 'expand' },
    { custom: 'delete', label: '删除' },
  ];
  assert('accessibilityActions 写的时候没有警告',
         warnings(() => { a.accessibilityActions = /** @type {any} */ (source); }), '');
  assert('accessibilityActions 读回规整过的列表', JSON.stringify(a.accessibilityActions), JSON.stringify([
    { action: 'longClick', label: '显示菜单' },
    { action: 'expand', label: null },
    { custom: 'delete', label: '删除' },
  ]));
  assert('accessibilityActions 读回冻结的数组', Object.isFrozen(a.accessibilityActions), true);
  assert('accessibilityActions 每一项也冻结', a.accessibilityActions.every((x) => Object.isFrozen(x)), true);
  assert('没改过时每次读到同一个数组', a.accessibilityActions === a.accessibilityActions, true);
  source.push({ custom: 'archive', label: '归档' });
  assert('写进去之后改原来的数组不影响', a.accessibilityActions.length, 3);
  const before = a.accessibilityActions;
  a.accessibilityActions = [{ action: 'click', label: '播放' }];
  assert('标准操作的 label 可以换', JSON.stringify(a.accessibilityActions), '[{"action":"click","label":"播放"}]');
  a.accessibilityActions = [{ action: 'click', label: /** @type {any} */ (5) }];
  assert('label 按字符串转', a.accessibilityActions[0].label, '5');
  a.accessibilityActions = [{ action: 'click', label: null }];
  assert('标准操作的 label 写 null 是没有', a.accessibilityActions[0].label, null);
  a.accessibilityActions = [];
  assert('写空数组是清空', a.accessibilityActions.length, 0);
  a.accessibilityActions = before;
  assert('写回原来的列表', a.accessibilityActions.length, 3);
  assert('写回的是一份新的副本', a.accessibilityActions === before, false);
  assert('44 个里这一版有的标准名都收',
         warnings(() => { a.accessibilityActions = actionNamesOn(sdk).map((name) => ({ action: /** @type {AccessibilityAction} */ (name) })); }), '');
  assert('全部标准名读回', a.accessibilityActions.map((x) => 'action' in x ? x.action : '').join(','), actionNamesOn(sdk).join(','));
  a.accessibilityActions = before;
  let kept = a.accessibilityActions;
  assert('标准名拼错打警告，列出全部名字',
         warnings(() => { a.accessibilityActions = /** @type {any} */ ([{ action: 'clik', label: '播放' }]); }),
         '[Nacre] accessibilityActions[0].action has no value "clik"; expected one of: ' +
         actionNamesOn(sdk).join(' / ') + ', ignored');
  assert('标准名拼错整次不生效', a.accessibilityActions, kept);
  assert('参数是别的节点上的位置的 setExtendedSelection 不在表里',
         warnings(() => { a.accessibilityActions = /** @type {any} */ ([{ action: 'setExtendedSelection' }]); }) !== '', true);
  assert('不在表里的名字整次不生效', a.accessibilityActions, kept);
  assert('action 和 custom 都写抛 TypeError',
         thrownMessage(() => { a.accessibilityActions = /** @type {any} */ ([{ action: 'click', custom: 'x', label: 'x' }]); }),
         'TypeError: accessibilityActions[0]: give either action or custom, not both');
  assert('action 和 custom 都没写抛 TypeError',
         thrownMessage(() => { a.accessibilityActions = /** @type {any} */ ([{ label: '播放' }]); }),
         'TypeError: accessibilityActions[0]: give either action or custom');
  assert('自定义操作少了 label 抛 TypeError',
         thrownMessage(() => { a.accessibilityActions = /** @type {any} */ ([{ custom: 'delete' }]); }),
         'TypeError: accessibilityActions[0]: custom action "delete" needs a label');
  assert('自定义操作的 label 是空串抛 TypeError',
         thrown(() => { a.accessibilityActions = [{ custom: 'delete', label: '' }]; }), 'TypeError');
  assert('自定义操作的名字是空串抛 TypeError',
         thrownMessage(() => { a.accessibilityActions = [{ custom: '', label: '删除' }]; }),
         'TypeError: accessibilityActions[0]: custom must not be empty');
  assert('同一个标准名写两次抛 TypeError',
         thrownMessage(() => { a.accessibilityActions = [{ action: 'click' }, { action: 'click', label: '播放' }]; }),
         'TypeError: accessibilityActions[1]: action "click" is already in the list');
  assert('同一个自定义名写两次抛 TypeError',
         thrownMessage(() => { a.accessibilityActions = [{ custom: 'delete', label: '删除' }, { custom: 'delete', label: '移除' }]; }),
         'TypeError: accessibilityActions[1]: custom action "delete" is already in the list');
  assert('标准名和自定义名一样不算重复',
         thrown(() => { a.accessibilityActions = [{ action: 'click' }, { custom: 'click', label: '另一个点击' }]; }), '没抛');
  a.accessibilityActions = before;
  kept = a.accessibilityActions;
  assert('写 null 抛 TypeError',
         thrownMessage(() => { a.accessibilityActions = /** @type {any} */ (null); }),
         'TypeError: accessibilityActions: expected an array of actions, got null');
  assert('写一个字符串抛 TypeError', thrown(() => { a.accessibilityActions = /** @type {any} */ ('click'); }), 'TypeError');
  assert('数组里一项不是对象抛 TypeError',
         thrownMessage(() => { a.accessibilityActions = /** @type {any} */ (['click']); }),
         'TypeError: accessibilityActions[0]: expected an object { action, label } or { custom, label }, got "click"');
  assert('抛了之后值不变', a.accessibilityActions, kept);

  // ===== AccessibilityActionEvent =====
  const e1 = new AccessibilityActionEvent('accessibilityaction', { action: 'click', cancelable: true });
  assert('AccessibilityActionEvent：action', e1.action, 'click');
  assert('AccessibilityActionEvent：没给 custom 是 null', e1.custom, null);
  assert('AccessibilityActionEvent：cancelable 照 init', e1.cancelable, true);
  const e2 = new AccessibilityActionEvent('accessibilityaction', { custom: 'delete' });
  assert('AccessibilityActionEvent：custom', e2.custom, 'delete');
  assert('AccessibilityActionEvent：没给 action 是 null', e2.action, null);
  assert('AccessibilityActionEvent 是 Event', e2 instanceof Event, true);
  assert('AccessibilityActionEvent：init 两个都没给抛 TypeError',
         thrown(() => new AccessibilityActionEvent('accessibilityaction', /** @type {any} */ ({}))), 'TypeError');
  assert('AccessibilityActionEvent：没给 init 抛 TypeError',
         thrown(() => new /** @type {any} */ (AccessibilityActionEvent)('accessibilityaction')), 'TypeError');
  assert('AccessibilityActionEvent：两个都给了抛 TypeError',
         thrown(() => new AccessibilityActionEvent('accessibilityaction', /** @type {any} */ ({ action: 'click', custom: 'x' }))), 'TypeError');

  // ===== performAccessibilityAction while free and with wrong arguments =====
  const free = new View();
  assert('自由时 performAccessibilityAction 抛 InvalidStateError',
         thrown(() => free.performAccessibilityAction('click')), 'InvalidStateError');
  assert('不带参数抛 TypeError',
         thrown(() => /** @type {any} */ (free).performAccessibilityAction()), 'TypeError');
  assert('名字不认识抛 TypeError，列出全部名字',
         thrownMessage(() => free.performAccessibilityAction(/** @type {any} */ ('clik'))),
         'TypeError: performAccessibilityAction has no value "clik"; expected one of: ' + actionNamesOn(sdk).join(' / '));
  assert('不收自定义操作',
         thrown(() => free.performAccessibilityAction(/** @type {any} */ ({ custom: 'delete' }))), 'TypeError');

  // ===== Attached: the native screen reader tree =====
  const root = new LinearLayout();
  root.orientation = 'vertical';
  /** @type {Record<string, View>} */
  const byRole = {};
  for (const name of roleNames) {
    const r = new View();
    r.contentDescription = 'role-' + name;
    r.accessibilityRole = /** @type {any} */ (name);
    r.layout = { width: 20, height: 4 };
    root.addView(r);
    byRole[name] = r;
  }
  const plainView = new View();
  plainView.contentDescription = 'plain-view';
  const plainText = new TextView();
  plainText.contentDescription = 'plain-text';
  plainText.text = '文字';
  const noneText = new TextView();
  noneText.contentDescription = 'none-text';
  noneText.text = '没有角色的文字';
  noneText.accessibilityRole = 'none';
  const box = new View();
  box.contentDescription = 'check-box';
  box.accessibilityRole = 'checkbox';
  box.accessibilityChecked = true;
  const unchecked = new View();
  unchecked.contentDescription = 'check-off';
  unchecked.accessibilityRole = 'switch';
  unchecked.accessibilityChecked = false;
  const actions = new View();
  actions.contentDescription = 'actions';
  actions.accessibilityActions = [{ action: 'longClick', label: '显示菜单' }, { custom: 'delete', label: '删除' }];
  // Nothing to read, only a role: the delegate goes on with the first use, and then the system
  // counts the view as one the screen reader sees
  const emptyRole = new View();
  emptyRole.accessibilityRole = 'progressbar';
  for (const x of [plainView, plainText, noneText, box, unchecked, actions, emptyRole]) {
    x.layout = { width: 20, height: 4 };
    root.addView(x);
  }
  assert('挂上时设到原生没有警告', warnings(() => { activity.contentView = root; }), '');
  await settle();
  let nodes = await uiNodes();
  assert('读屏树：18 个角色都换成了对应的类名',
         nodes === null ? null : roleNames.filter((name) => classOf(nodes, 'role-' + name) !== roleClasses[/** @type {keyof typeof roleClasses} */ (name)]).join(','), '');
  assert('读屏树：没设角色的 View 还是 android.view.View', classOf(nodes, 'plain-view'), 'android.view.View');
  assert('读屏树：没设角色的 TextView 还是 android.widget.TextView', classOf(nodes, 'plain-text'), 'android.widget.TextView');
  assert('读屏树：TextView 设 none 是 android.view.View', classOf(nodes, 'none-text'), 'android.view.View');
  assert('读屏树：勾上的复选框 checkable、checked', checkOf(nodes, 'check-box'), 'true,true');
  assert('读屏树：没勾上的开关 checkable、没 checked', checkOf(nodes, 'check-off'), 'true,false');
  assert('读屏树：没设 accessibilityChecked 的不能勾选', checkOf(nodes, 'plain-view'), 'false,false');
  // A switch gets the system's "On" / "Off" as its state description on the native node only (what is
  // spoken is checked by ear: uiautomator does not dump state descriptions). JS reads what it wrote
  assert('开关：原生补的默认状态描述不改 JS 读回的值', unchecked.stateDescription, null);
  assert('开关：JS 写自己的状态描述没有警告', warnings(() => { unchecked.stateDescription = '已关'; }), '');
  assert('开关：读回 JS 写的状态描述', unchecked.stateDescription, '已关');
  unchecked.stateDescription = null;
  assert('开关：写回 null 读回 null', unchecked.stateDescription, null);
  assert('挂着时 isAccessibilityFocused 是 false（读屏没开）', plainView.isAccessibilityFocused, false);
  const seen = await uiNodes(true);
  assert('读屏看得到的节点里有只设了角色的空视图',
         seen === null ? null : seen.some((n) => n.className === 'android.widget.ProgressBar'), true);

  // Cells of a list: what bindview writes reaches the native node. While accessibility is on the
  // list puts its own delegate on a bound cell and keeps the cell's in it
  const list = new RecyclerView();
  list.layoutManager = new LinearLayoutManager();
  list.layout = { width: 'matchParent', height: 60 };
  list.addEventListener('createview', (e) => {
    const cell = new TextView();
    cell.layout = { width: 'matchParent', height: 20 };
    e.view = cell;
  });
  list.addEventListener('bindview', (e) => {
    const cell = /** @type {TextView} */ (e.view);
    cell.text = '格子 ' + e.id;
    cell.contentDescription = 'cell-' + e.id;
    cell.accessibilityRole = 'checkbox';
    cell.accessibilityChecked = e.id === 'b';
  });
  list.items = ['a', 'b'];
  root.addView(list);
  await settle();
  nodes = await uiNodes();
  assert('读屏树：格子在 bindview 里写的角色设上了', classOf(nodes, 'cell-a') + ',' + classOf(nodes, 'cell-b'),
         'android.widget.CheckBox,android.widget.CheckBox');
  assert('读屏树：格子在 bindview 里写的勾选设上了', checkOf(nodes, 'cell-a') + '/' + checkOf(nodes, 'cell-b'),
         'true,false/true,true');
  root.removeView(list);

  // Changed while attached
  byRole.button.accessibilityRole = null;
  box.accessibilityChecked = false;
  unchecked.accessibilityChecked = null;
  plainText.accessibilityRole = 'button';
  await settle();
  nodes = await uiNodes();
  assert('读屏树：挂着时写 null 变回这个类自己的类名', classOf(nodes, 'role-button'), 'android.view.View');
  assert('读屏树：挂着时给 TextView 设 button', classOf(nodes, 'plain-text'), 'android.widget.Button');
  assert('读屏树：挂着时改成没勾上', checkOf(nodes, 'check-box'), 'true,false');
  assert('读屏树：挂着时写 null 变成不能勾选', checkOf(nodes, 'check-off'), 'false,false');
  if (sdk >= 36) {
    box.accessibilityChecked = 'partial';
    await settle();
    nodes = await uiNodes();
    assert('读屏树：partial 是能勾选的', nodeOf(nodes, 'check-box')?.checkable ?? null, true);
  }

  // Taken down and put back: what was written while detached is set when put back
  activity.contentView = null;
  plainView.accessibilityRole = 'img';
  plainView.accessibilityChecked = true;
  assert('放回去时重设没有警告', warnings(() => { activity.contentView = root; }), '');
  await settle();
  nodes = await uiNodes();
  assert('读屏树：拿下来时写的角色放回去时设上了', classOf(nodes, 'plain-view'), 'android.widget.ImageView');
  assert('读屏树：拿下来时写的勾选放回去时设上了', checkOf(nodes, 'plain-view'), 'true,true');

  // ===== performAccessibilityAction and the accessibilityaction event =====
  /** @type {string[]} */
  const order = [];
  let clicks = 0;
  /** @type {any} */
  let lastEvent = null;
  const onAction = (/** @type {AccessibilityActionEvent} */ e) => {
    lastEvent = e;
    order.push('event:' + e.action);
  };
  const onClick = () => { clicks++; };
  plainView.addEventListener('accessibilityaction', onAction);
  plainView.addEventListener('click', onClick);
  order.push('before');
  const clicked = plainView.performAccessibilityAction('click');
  order.push('after');
  assert('performAccessibilityAction 当场派发 accessibilityaction（调用返回之前）', order.join(','), 'before,event:click,after');
  assert('performAccessibilityAction("click") 返回 true', clicked, true);
  assert('事件的 action 是 click', lastEvent && lastEvent.action, 'click');
  assert('事件的 custom 是 null', lastEvent && lastEvent.custom, null);
  assert('事件可以取消', lastEvent && lastEvent.cancelable, true);
  assert('事件的 target 是这个视图', lastEvent && lastEvent.target === plainView, true);
  assert('事件是 AccessibilityActionEvent', lastEvent instanceof AccessibilityActionEvent, true);
  assert('没取消：之后来了 click', await waitFor(() => clicks === 1, 2000), true);

  // Canceled: the default step is not done, and it counts as handled
  const cancel = (/** @type {Event} */ e) => { e.preventDefault(); };
  plainView.addEventListener('accessibilityaction', cancel);
  const handled = plainView.performAccessibilityAction('click');
  assert('取消了 performAccessibilityAction 也返回 true', handled, true);
  await sleep(500);
  assert('取消了不做默认的那一步：没有 click', clicks, 1);
  plainView.removeEventListener('accessibilityaction', cancel);

  // Inside the listener JS can change state; the change holds after the call returns
  const toggle = new View();
  toggle.contentDescription = 'toggle';
  toggle.accessibilityRole = 'switch';
  toggle.accessibilityChecked = false;
  toggle.layout = { width: 20, height: 4 };
  root.addView(toggle);
  toggle.addEventListener('accessibilityaction', (e) => {
    if (e.action === 'click') toggle.accessibilityChecked = !toggle.accessibilityChecked;
  });
  toggle.addEventListener('click', () => {});
  assert('监听器里改状态：performAccessibilityAction 返回 true', toggle.performAccessibilityAction('click'), true);
  assert('监听器里改的状态调用返回后还在', toggle.accessibilityChecked, true);
  await settle();
  nodes = await uiNodes();
  assert('读屏树：监听器里改的勾选设到了原生', checkOf(nodes, 'toggle'), 'true,true');

  // A view that cannot be clicked: nothing to do, returns false (the event is still dispatched)
  const still = new View();
  still.layout = { width: 20, height: 4 };
  root.addView(still);
  let stillEvents = 0;
  still.addEventListener('accessibilityaction', () => { stillEvents++; });
  assert('不能点的视图 performAccessibilityAction("click") 返回 false', still.performAccessibilityAction('click'), false);
  assert('不能点的视图也派发了事件', stillEvents, 1);
  assert('读屏没开时 accessibilityFocus 返回 false', still.performAccessibilityAction('accessibilityFocus'), false);
  assert('读屏没开时 isAccessibilityFocused 还是 false', still.isAccessibilityFocused, false);

  // After the listener is removed, no more events
  plainView.removeEventListener('accessibilityaction', onAction);
  order.length = 0;
  plainView.performAccessibilityAction('click');
  assert('拿掉监听器之后不再收到 accessibilityaction', order.length, 0);
  assert('没有监听器时照样做默认的那一步', await waitFor(() => clicks === 2, 2000), true);

  // Taken down: an action throws again
  activity.contentView = null;
  assert('拿下来之后 performAccessibilityAction 抛 InvalidStateError',
         thrown(() => plainView.performAccessibilityAction('click')), 'InvalidStateError');
  assert('拿下来之后 isAccessibilityFocused 是 null', plainView.isAccessibilityFocused, null);
  assert('拿下来之后状态还在', plainView.accessibilityRole, 'img');
}

/**
 * The screen reader's focus: only moves while TalkBack is on. Turns TalkBack on once (the runner's
 * "talkback on / off", restored when the script exits). TalkBack shows its tutorial two or three
 * seconds after it is turned on, so the focus is moved and cleared right after it is on, without
 * waiting in between
 * @param {import("../main.js").StepContext} ctx
 */
export async function stepAccessibilityDelegateTalkBack(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  console.log('  --- 无障碍：读屏焦点 ---');
  const am = application.accessibilityManager;

  const target = new TextView();
  target.text = '读屏焦点';
  let focusEvents = 0;
  let blurEvents = 0;
  /** @type {string[]} */
  const actions = [];
  target.addEventListener('accessibilityfocus', () => { focusEvents++; });
  target.addEventListener('accessibilityblur', () => { blurEvents++; });
  target.addEventListener('accessibilityaction', (e) => { actions.push(String(e.action)); });
  activity.contentView = target;

  request('talkback on');
  const on = await waitFor(() => am.isTouchExplorationEnabled === true, 10000);
  assert('开了 TalkBack', on, true);
  const focused = target.performAccessibilityAction('accessibilityFocus');
  const focusedNow = target.isAccessibilityFocused;
  const cleared = target.performAccessibilityAction('clearAccessibilityFocus');
  const clearedNow = target.isAccessibilityFocused;
  assert('开着读屏：accessibilityFocus 返回 true', focused, true);
  assert('开着读屏：之后 isAccessibilityFocused 是 true', focusedNow, true);
  assert('开着读屏：clearAccessibilityFocus 返回 true', cleared, true);
  assert('开着读屏：之后 isAccessibilityFocused 是 false', clearedNow, false);
  assert('两次都派发了 accessibilityaction', actions.slice(0, 2).join(','), 'accessibilityFocus,clearAccessibilityFocus');
  assert('来了 accessibilityfocus', await waitFor(() => focusEvents >= 1, 2000), true);
  assert('来了 accessibilityblur', await waitFor(() => blurEvents >= 1, 2000), true);

  request('talkback off');
  await waitFor(() => am.isTouchExplorationEnabled === false, 10000);
  activity.contentView = null;
}
