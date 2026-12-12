// Accessibility, third part: more of what the screen reader takes from a view's node. The role
// description (accessibilityRoleDescription), the range of a slider or progress bar
// (accessibilityRangeInfo), whether the view is selected (isSelected, which Java passes down to the
// children), whether it is expanded (accessibilityExpanded, Android 16 and later), its place in a
// collection (accessibilityCollectionInfo on the container, accessibilityCollectionItemInfo on an
// item), removing an action the system adds ({ action, remove: true } in accessibilityActions), and
// the standard actions that take arguments (setProgress, setText...: the event's arguments, and the
// second argument of performAccessibilityAction).
//
// Following the general rules for binding classes: all of these are state (JS is the source of
// truth, writable while free, set on native when attached); isSelected is state the system also
// changes (a parent passes it down), so it reads native while attached and is read back into JS
// when detached. A misspelled name in a property logs a warning and leaves the value unchanged; a
// wrong shape throws TypeError, a value out of range RangeError. Members an older system lacks
// (itemCount before Android 15, the titles before 13, sortDirection before 16 QPR2) are ignored
// there like unknown keys, and not in what is read back.
//
// What reaches the native side and shows in uiautomator dump: selected, and clickable /
// long-clickable / scrollable after removing the actions they go with. The role description, the
// range, the expanded state, the collection and the actions are not in the dump: here only the
// values read back, the warnings and errors, and performAccessibilityAction's round trip through the
// native delegate (the arguments are built into a Bundle and read back out of it) are checked.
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

/**
 * @typedef {{ text: string, contentDesc: string, className: string, clickable: boolean,
 *   longClickable: boolean, scrollable: boolean, selected: boolean }} UiNode
 */

/**
 * Asks the test server on the Mac to dump the screen structure once (/ui, the full tree). null on
 * error, with the reason logged
 * @returns {Promise<UiNode[] | null>}
 */
async function uiNodes() {
  try {
    const res = await fetch(TEST_SERVER_ORIGIN + '/ui?compressed=0');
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
 * One flag of the node named desc ('没有' if there is no such node; null if the dump failed)
 * @param {UiNode[] | null} nodes @param {string} desc
 * @param {'clickable' | 'longClickable' | 'scrollable' | 'selected'} flag
 */
function flagOf(nodes, desc, flag) {
  if (nodes === null) return null;
  const n = nodes.find((x) => x.contentDesc === desc);
  return n === undefined ? '没有' : n[flag];
}

/** Let native lay out and draw before the dump */
const settle = () => sleep(300);

/** @param {unknown} v */
const json = (v) => JSON.stringify(v);

/** @param {import("../main.js").StepContext} ctx */
export async function stepAccessibilityNode(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  const sdk = Build.VERSION.SDK_INT;
  // Android 16 QPR2 is 3600001; before Android 16 there is no SDK_INT_FULL
  const sdkFull = Build.VERSION.SDK_INT_FULL ?? sdk * 100000;
  console.log('  --- 无障碍：角色描述、范围、选中、展开、集合、去掉和带参数的操作 ---');

  // ===== accessibilityRoleDescription =====
  const d = new View();
  assert('accessibilityRoleDescription 默认 null', d.accessibilityRoleDescription, null);
  d.accessibilityRoleDescription = '标签页';
  assert('accessibilityRoleDescription 写什么读什么', d.accessibilityRoleDescription, '标签页');
  d.accessibilityRoleDescription = /** @type {any} */ (5);
  assert('accessibilityRoleDescription 按字符串转', d.accessibilityRoleDescription, '5');
  d.accessibilityRoleDescription = '';
  assert('accessibilityRoleDescription 写空串读空串', d.accessibilityRoleDescription, '');
  d.accessibilityRoleDescription = null;
  assert('accessibilityRoleDescription 写 null 是 null', d.accessibilityRoleDescription, null);
  d.accessibilityRoleDescription = '链接';
  d.accessibilityRoleDescription = /** @type {any} */ (undefined);
  assert('accessibilityRoleDescription 写 undefined 是 null', d.accessibilityRoleDescription, null);

  // ===== accessibilityRangeInfo =====
  const rangeTypes = sdk >= 36 ? 'int / float / percent / indeterminate' : 'int / float / percent';
  const r = new View();
  assert('accessibilityRangeInfo 默认 null', r.accessibilityRangeInfo, null);
  const rangeSource = { type: /** @type {const} */ ('int'), min: 0, max: 100, current: 30 };
  assert('accessibilityRangeInfo 写的时候没有警告', warnings(() => { r.accessibilityRangeInfo = rangeSource; }), '');
  assert('accessibilityRangeInfo 读回规整过的对象', json(r.accessibilityRangeInfo),
         json({ type: 'int', min: 0, max: 100, current: 30 }));
  assert('accessibilityRangeInfo 读回冻结的对象', Object.isFrozen(r.accessibilityRangeInfo), true);
  assert('没改过时每次读到同一个对象', r.accessibilityRangeInfo === r.accessibilityRangeInfo, true);
  rangeSource.current = 50;
  assert('写进去之后改原来的对象不影响', r.accessibilityRangeInfo?.current, 30);
  r.accessibilityRangeInfo = { type: 'float', current: 0.5 };
  assert('min、max 没写是 null（没有上下限）', json(r.accessibilityRangeInfo),
         json({ type: 'float', min: null, max: null, current: 0.5 }));
  r.accessibilityRangeInfo = { type: 'percent', min: null, max: 100, current: 40 };
  assert('min 写 null 是没有下限', json(r.accessibilityRangeInfo), json({ type: 'percent', min: null, max: 100, current: 40 }));
  r.accessibilityRangeInfo = /** @type {any} */ ({ type: 'int', min: '0', max: '10', current: '3' });
  assert('数按 Number() 转', json(r.accessibilityRangeInfo), json({ type: 'int', min: 0, max: 10, current: 3 }));
  r.accessibilityRangeInfo = { type: 'int', min: 5, max: 5, current: 5 };
  assert('min 等于 max 可以', r.accessibilityRangeInfo?.current, 5);
  r.accessibilityRangeInfo = null;
  assert('accessibilityRangeInfo 写 null 是 null', r.accessibilityRangeInfo, null);
  r.accessibilityRangeInfo = { type: 'int', min: 0, max: 10, current: 3 };
  r.accessibilityRangeInfo = /** @type {any} */ (undefined);
  assert('accessibilityRangeInfo 写 undefined 是 null', r.accessibilityRangeInfo, null);
  r.accessibilityRangeInfo = { type: 'int', min: 0, max: 10, current: 3 };
  const keptRange = r.accessibilityRangeInfo;
  assert('accessibilityRangeInfo 写字符串抛 TypeError',
         thrownMessage(() => { r.accessibilityRangeInfo = /** @type {any} */ ('abc'); }),
         'TypeError: accessibilityRangeInfo: expected an object like { type, min, max, current } or null, got "abc"');
  assert('accessibilityRangeInfo 没写 type 抛 TypeError',
         thrownMessage(() => { r.accessibilityRangeInfo = /** @type {any} */ ({ current: 3 }); }),
         'TypeError: accessibilityRangeInfo: type is required');
  assert('type 写错打警告，列出全部名字',
         warnings(() => { r.accessibilityRangeInfo = /** @type {any} */ ({ type: 'integer', current: 3 }); }),
         '[Nacre] accessibilityRangeInfo.type has no value "integer"; expected one of: ' + rangeTypes + ', ignored');
  assert('type 写错值不变', r.accessibilityRangeInfo, keptRange);
  assert('没写 current 抛 TypeError',
         thrownMessage(() => { r.accessibilityRangeInfo = /** @type {any} */ ({ type: 'int', min: 0, max: 10 }); }),
         'TypeError: accessibilityRangeInfo: current is required');
  assert('current 写 null 也抛 TypeError',
         thrown(() => { r.accessibilityRangeInfo = /** @type {any} */ ({ type: 'int', current: null }); }), 'TypeError');
  assert('current 不是数抛 TypeError',
         thrownMessage(() => { r.accessibilityRangeInfo = /** @type {any} */ ({ type: 'int', current: 'abc' }); }),
         'TypeError: accessibilityRangeInfo.current: expected a finite number, got "abc"');
  assert('min 是 Infinity 抛 TypeError（没有下限写 null）',
         thrown(() => { r.accessibilityRangeInfo = { type: 'int', min: -Infinity, current: 3 }; }), 'TypeError');
  assert('min 大于 max 抛 RangeError',
         thrownMessage(() => { r.accessibilityRangeInfo = { type: 'int', min: 10, max: 0, current: 3 }; }),
         'RangeError: accessibilityRangeInfo: min 10 is greater than max 0');
  assert('current 小于 min 抛 RangeError',
         thrownMessage(() => { r.accessibilityRangeInfo = { type: 'int', min: 0, max: 10, current: -1 }; }),
         'RangeError: accessibilityRangeInfo: current -1 is outside min 0 and max 10');
  assert('current 大于 max 抛 RangeError',
         thrown(() => { r.accessibilityRangeInfo = { type: 'float', min: 0, max: 1, current: 1.5 }; }), 'RangeError');
  assert('只有下限时 current 小于它也抛 RangeError',
         thrown(() => { r.accessibilityRangeInfo = { type: 'int', min: 0, current: -3 }; }), 'RangeError');
  assert('抛了之后值不变', r.accessibilityRangeInfo, keptRange);
  if (sdk >= 36) {
    assert('indeterminate 没有警告',
           warnings(() => { r.accessibilityRangeInfo = { type: 'indeterminate' }; }), '');
    assert('indeterminate 读回三个 null', json(r.accessibilityRangeInfo),
           json({ type: 'indeterminate', min: null, max: null, current: null }));
    assert('indeterminate 带 current 抛 TypeError',
           thrownMessage(() => { r.accessibilityRangeInfo = /** @type {any} */ ({ type: 'indeterminate', current: 3 }); }),
           'TypeError: accessibilityRangeInfo: an indeterminate range takes no min, max or current');
    assert('indeterminate 的 min、max 写 null 可以',
           thrown(() => { r.accessibilityRangeInfo = /** @type {any} */ ({ type: 'indeterminate', min: null, max: null }); }), '没抛');
  } else {
    assert('Android 16 以前写 indeterminate 打警告',
           warnings(() => { r.accessibilityRangeInfo = /** @type {any} */ ({ type: 'indeterminate' }); }),
           '[Nacre] accessibilityRangeInfo.type has no value "indeterminate"; expected one of: ' + rangeTypes + ', ignored');
    assert('Android 16 以前写 indeterminate 值不变', r.accessibilityRangeInfo, keptRange);
  }

  // ===== isSelected =====
  const s = new View();
  assert('isSelected 默认 false', s.isSelected, false);
  s.isSelected = true;
  assert('isSelected 写 true 读 true', s.isSelected, true);
  s.isSelected = /** @type {any} */ (0);
  assert('isSelected 按真假值转', s.isSelected, false);
  // Like Java's ViewGroup.setSelected: writing it on a parent writes it on every descendant, but
  // only when the value changes (Java passes it down only then)
  const group = new LinearLayout();
  const child = new View();
  const inner = new LinearLayout();
  const grandchild = new View();
  inner.addView(grandchild);
  group.addView(child);
  group.addView(inner);
  group.isSelected = true;
  assert('自由时写父视图的 isSelected，子视图跟着变', child.isSelected, true);
  assert('孙视图也跟着变', grandchild.isSelected, true);
  const late = new View();
  group.addView(late);
  assert('之后才加进来的子视图不跟着变（照 Java 的 addView）', late.isSelected, false);
  group.isSelected = true;
  assert('父视图再写一样的值不往下传', late.isSelected, false);
  group.isSelected = false;
  assert('父视图写 false，子视图跟着变回 false', child.isSelected + ',' + grandchild.isSelected + ',' + late.isSelected,
         'false,false,false');
  inner.isSelected = true;
  group.isSelected = false;
  assert('父视图没变时子视图自己的值不动', inner.isSelected, true);
  inner.isSelected = false;

  // ===== accessibilityExpanded (Android 16 and later) =====
  if (sdk >= 36) {
    const e = /** @type {View & { accessibilityExpanded: boolean | 'partial' | null }} */ (new View());
    assert('Android 16 起 View 上有 accessibilityExpanded', 'accessibilityExpanded' in View.prototype, true);
    assert('accessibilityExpanded 默认 null', e.accessibilityExpanded, null);
    e.accessibilityExpanded = true;
    assert('accessibilityExpanded 写 true 读 true', e.accessibilityExpanded, true);
    e.accessibilityExpanded = false;
    assert('accessibilityExpanded 写 false 读 false', e.accessibilityExpanded, false);
    e.accessibilityExpanded = 'partial';
    assert('accessibilityExpanded 写 partial 读 partial', e.accessibilityExpanded, 'partial');
    e.accessibilityExpanded = /** @type {any} */ (1);
    assert('accessibilityExpanded 按真假值转', e.accessibilityExpanded, true);
    assert('accessibilityExpanded 写别的字符串打警告',
           warnings(() => { e.accessibilityExpanded = /** @type {any} */ ('full'); }),
           '[Nacre] accessibilityExpanded: expected true, false, "partial" or null, got "full", ignored');
    assert('accessibilityExpanded 写错值不变', e.accessibilityExpanded, true);
    e.accessibilityExpanded = null;
    assert('accessibilityExpanded 写 null 是 null', e.accessibilityExpanded, null);
  } else {
    assert('Android 16 以前 View 上没有 accessibilityExpanded', 'accessibilityExpanded' in View.prototype, false);
  }

  // ===== accessibilityCollectionInfo =====
  const withCounts = sdk >= 35;
  const c = new View();
  assert('accessibilityCollectionInfo 默认 null', c.accessibilityCollectionInfo, null);
  c.accessibilityCollectionInfo = { rowCount: 5, columnCount: 1 };
  assert('accessibilityCollectionInfo 读回规整过的对象', json(c.accessibilityCollectionInfo), json(Object.assign(
    { rowCount: 5, columnCount: 1, isHierarchical: false, selectionMode: 'none' },
    withCounts ? { itemCount: null, importantForAccessibilityItemCount: null } : {})));
  assert('accessibilityCollectionInfo 读回冻结的对象', Object.isFrozen(c.accessibilityCollectionInfo), true);
  assert('accessibilityCollectionInfo 每次读到同一个对象', c.accessibilityCollectionInfo === c.accessibilityCollectionInfo, true);
  c.accessibilityCollectionInfo = {};
  assert('什么都没写：行数、列数是 null（不知道）',
         json([c.accessibilityCollectionInfo?.rowCount, c.accessibilityCollectionInfo?.columnCount]), json([null, null]));
  c.accessibilityCollectionInfo = /** @type {any} */ ({ rowCount: 2.7, columnCount: '3', isHierarchical: 1, selectionMode: 'multiple' });
  assert('整数向零取整、按真假值转', json([c.accessibilityCollectionInfo?.rowCount, c.accessibilityCollectionInfo?.columnCount,
                                     c.accessibilityCollectionInfo?.isHierarchical, c.accessibilityCollectionInfo?.selectionMode]),
         json([2, 3, true, 'multiple']));
  c.accessibilityCollectionInfo = { selectionMode: 'single' };
  assert('selectionMode 写 single', c.accessibilityCollectionInfo?.selectionMode, 'single');
  const keptCollection = c.accessibilityCollectionInfo;
  assert('selectionMode 写错打警告',
         warnings(() => { c.accessibilityCollectionInfo = /** @type {any} */ ({ selectionMode: 'singel' }); }),
         '[Nacre] accessibilityCollectionInfo.selectionMode has no value "singel"; expected one of: none / single / multiple, ignored');
  assert('selectionMode 写错值不变', c.accessibilityCollectionInfo, keptCollection);
  assert('rowCount 是负数抛 RangeError',
         thrownMessage(() => { c.accessibilityCollectionInfo = { rowCount: -1 }; }),
         'RangeError: accessibilityCollectionInfo.rowCount: -1 is negative');
  assert('columnCount 不是数抛 TypeError',
         thrownMessage(() => { c.accessibilityCollectionInfo = /** @type {any} */ ({ columnCount: 'abc' }); }),
         'TypeError: accessibilityCollectionInfo.columnCount: expected a finite number, got "abc"');
  assert('accessibilityCollectionInfo 写数抛 TypeError',
         thrownMessage(() => { c.accessibilityCollectionInfo = /** @type {any} */ (3); }),
         'TypeError: accessibilityCollectionInfo: expected an object or null, got 3');
  assert('抛了之后值不变', c.accessibilityCollectionInfo, keptCollection);
  c.accessibilityCollectionInfo = { rowCount: 10, columnCount: 1, itemCount: 10, importantForAccessibilityItemCount: 8 };
  if (withCounts) {
    assert('Android 15 起：itemCount、importantForAccessibilityItemCount 读得回来',
           json([c.accessibilityCollectionInfo?.itemCount, c.accessibilityCollectionInfo?.importantForAccessibilityItemCount]), json([10, 8]));
    assert('itemCount 是负数抛 RangeError',
           thrown(() => { c.accessibilityCollectionInfo = { itemCount: -2 }; }), 'RangeError');
  } else {
    assert('Android 15 以前：itemCount 当成不认识的键，读回里没有',
           c.accessibilityCollectionInfo !== null && 'itemCount' in c.accessibilityCollectionInfo, false);
    assert('Android 15 以前：别的照常', c.accessibilityCollectionInfo?.rowCount, 10);
  }
  c.accessibilityCollectionInfo = null;
  assert('accessibilityCollectionInfo 写 null 是 null', c.accessibilityCollectionInfo, null);

  // ===== accessibilityCollectionItemInfo =====
  const withTitles = sdk >= 33;
  const withSort = sdkFull >= 3600001;
  const sortNames = 'none / ascending / descending / other';
  const ci = new View();
  assert('accessibilityCollectionItemInfo 默认 null', ci.accessibilityCollectionItemInfo, null);
  ci.accessibilityCollectionItemInfo = { rowIndex: 3 };
  assert('accessibilityCollectionItemInfo 读回规整过的对象', json(ci.accessibilityCollectionItemInfo), json(Object.assign(
    { rowIndex: 3, rowSpan: 1, columnIndex: 0, columnSpan: 1 },
    withTitles ? { rowTitle: null, columnTitle: null } : {},
    withSort ? { sortDirection: 'none' } : {})));
  assert('accessibilityCollectionItemInfo 读回冻结的对象', Object.isFrozen(ci.accessibilityCollectionItemInfo), true);
  ci.accessibilityCollectionItemInfo = { rowIndex: 1, rowSpan: 2, columnIndex: 4, columnSpan: 3 };
  assert('四个下标和跨度都读得回来',
         json([ci.accessibilityCollectionItemInfo?.rowIndex, ci.accessibilityCollectionItemInfo?.rowSpan,
               ci.accessibilityCollectionItemInfo?.columnIndex, ci.accessibilityCollectionItemInfo?.columnSpan]),
         json([1, 2, 4, 3]));
  const keptItem = ci.accessibilityCollectionItemInfo;
  assert('rowIndex 是负数抛 RangeError',
         thrownMessage(() => { ci.accessibilityCollectionItemInfo = { rowIndex: -1 }; }),
         'RangeError: accessibilityCollectionItemInfo.rowIndex: -1 is negative');
  assert('rowSpan 是 0 抛 RangeError',
         thrownMessage(() => { ci.accessibilityCollectionItemInfo = { rowSpan: 0 }; }),
         'RangeError: accessibilityCollectionItemInfo.rowSpan: 0 is less than 1');
  assert('accessibilityCollectionItemInfo 写字符串抛 TypeError',
         thrown(() => { ci.accessibilityCollectionItemInfo = /** @type {any} */ ('row'); }), 'TypeError');
  assert('抛了之后值不变', ci.accessibilityCollectionItemInfo, keptItem);
  ci.accessibilityCollectionItemInfo = { rowIndex: 0, rowTitle: '一月', columnTitle: /** @type {any} */ (2) };
  if (withTitles) {
    assert('Android 13 起：行列标题读得回来，按字符串转',
           json([ci.accessibilityCollectionItemInfo?.rowTitle, ci.accessibilityCollectionItemInfo?.columnTitle]), json(['一月', '2']));
  } else {
    assert('Android 13 以前：行列标题当成不认识的键',
           ci.accessibilityCollectionItemInfo !== null && 'rowTitle' in ci.accessibilityCollectionItemInfo, false);
  }
  ci.accessibilityCollectionItemInfo = { rowIndex: 0, sortDirection: 'ascending' };
  if (withSort) {
    assert('Android 16 QPR2 起：sortDirection 读得回来', ci.accessibilityCollectionItemInfo?.sortDirection, 'ascending');
    const keptSort = ci.accessibilityCollectionItemInfo;
    assert('sortDirection 写错打警告',
           warnings(() => { ci.accessibilityCollectionItemInfo = /** @type {any} */ ({ sortDirection: 'up' }); }),
           '[Nacre] accessibilityCollectionItemInfo.sortDirection has no value "up"; expected one of: ' + sortNames + ', ignored');
    assert('sortDirection 写错值不变', ci.accessibilityCollectionItemInfo, keptSort);
  } else {
    assert('Android 16 QPR2 以前：sortDirection 当成不认识的键',
           ci.accessibilityCollectionItemInfo !== null && 'sortDirection' in ci.accessibilityCollectionItemInfo, false);
  }
  ci.accessibilityCollectionItemInfo = null;
  assert('accessibilityCollectionItemInfo 写 null 是 null', ci.accessibilityCollectionItemInfo, null);

  // ===== accessibilityActions: removing what the system adds =====
  const a = new View();
  assert('去掉 click 写的时候没有警告',
         warnings(() => { a.accessibilityActions = [{ action: 'click', remove: true }, { action: 'longClick', label: '菜单' }]; }), '');
  assert('去掉的那一项读回 { action, remove: true }', json(a.accessibilityActions),
         json([{ action: 'click', remove: true }, { action: 'longClick', label: '菜单' }]));
  assert('去掉的那一项也冻结', Object.isFrozen(a.accessibilityActions[0]), true);
  a.accessibilityActions = [{ action: 'click', remove: false }];
  assert('remove 写 false 是普通的一项', json(a.accessibilityActions), json([{ action: 'click', label: null }]));
  a.accessibilityActions = /** @type {any} */ ([{ action: 'click', remove: 1, label: null }]);
  assert('remove 按真假值转，label 写 null 可以', json(a.accessibilityActions), json([{ action: 'click', remove: true }]));
  const keptActions = a.accessibilityActions;
  assert('去掉的操作带 label 抛 TypeError',
         thrownMessage(() => { a.accessibilityActions = /** @type {any} */ ([{ action: 'click', remove: true, label: '播放' }]); }),
         'TypeError: accessibilityActions[0]: a removed action takes no label');
  assert('自定义操作不能去掉',
         thrownMessage(() => { a.accessibilityActions = /** @type {any} */ ([{ custom: 'x', label: 'x', remove: true }]); }),
         'TypeError: accessibilityActions[0]: only standard actions can be removed');
  assert('同一个名字又去掉又加上抛 TypeError',
         thrownMessage(() => { a.accessibilityActions = [{ action: 'click', remove: true }, { action: 'click', label: '播放' }]; }),
         'TypeError: accessibilityActions[1]: action "click" is already in the list');
  assert('抛了之后值不变', a.accessibilityActions, keptActions);

  // ===== The standard actions that take arguments are in the table =====
  /** @type {AccessibilityAction[]} */
  const withArguments = ['moveWindow', 'nextAtMovementGranularity', 'nextHtmlElement', 'previousAtMovementGranularity',
                         'previousHtmlElement', 'scrollToPosition', 'setProgress', 'setSelection', 'setText'];
  if (sdk >= 34) withArguments.push(/** @type {AccessibilityAction} */ ('scrollInDirection'));
  assert('带参数的标准操作都收、都没有警告',
         warnings(() => { a.accessibilityActions = withArguments.map((name) => ({ action: name })); }), '');
  assert('带参数的标准操作读回', a.accessibilityActions.map((x) => 'action' in x ? x.action : '').join(','), withArguments.join(','));
  assert('setExtendedSelection 不在表里',
         warnings(() => { a.accessibilityActions = /** @type {any} */ ([{ action: 'setExtendedSelection' }]); }) !== '', true);
  if (sdk < 34) {
    assert('Android 14 以前 scrollInDirection 不在表里',
           warnings(() => { a.accessibilityActions = /** @type {any} */ ([{ action: 'scrollInDirection' }]); }) !== '', true);
  }

  // ===== AccessibilityActionEvent.arguments =====
  const e0 = new AccessibilityActionEvent('accessibilityaction', { action: 'click' });
  assert('AccessibilityActionEvent：没给 arguments 是 null', e0.arguments, null);
  const given = { value: 3 };
  const e1 = new AccessibilityActionEvent('accessibilityaction', { action: 'setProgress', arguments: given });
  assert('AccessibilityActionEvent：arguments 读得回来', e1.arguments?.value, 3);
  assert('AccessibilityActionEvent：arguments 是冻结的副本', Object.isFrozen(e1.arguments) && e1.arguments !== given, true);
  assert('AccessibilityActionEvent：arguments 写 null 是 null',
         new AccessibilityActionEvent('accessibilityaction', { action: 'click', arguments: null }).arguments, null);
  assert('AccessibilityActionEvent：arguments 不是对象抛 TypeError',
         thrown(() => new AccessibilityActionEvent('accessibilityaction', /** @type {any} */ ({ action: 'click', arguments: 5 }))),
         'TypeError');

  // ===== performAccessibilityAction with arguments: checked before anything else =====
  const free = new View();
  /**
   * @param {AccessibilityAction} action @param {unknown} args
   */
  const perform = (action, args) => thrownMessage(() => /** @type {any} */ (free).performAccessibilityAction(action, args));
  assert('参数对、但自由时抛 InvalidStateError',
         thrown(() => free.performAccessibilityAction('setProgress', { value: 1 })), 'InvalidStateError');
  assert('arguments 不是对象抛 TypeError', perform('click', 5),
         'TypeError: performAccessibilityAction: arguments: expected an object, got 5');
  assert('不带参数的操作，arguments 里的键不看', thrown(() => /** @type {any} */ (free).performAccessibilityAction('click', { foo: 1 })),
         'InvalidStateError');
  assert('setProgress 没给 value 抛 TypeError', perform('setProgress', undefined),
         'TypeError: performAccessibilityAction: arguments.value is required for "setProgress"');
  assert('类型上 setProgress 也必须带 value',
         // @ts-expect-error setProgress needs { value }
         thrown(() => free.performAccessibilityAction('setProgress')), 'TypeError');
  assert('setProgress 的 value 不是数抛 TypeError', perform('setProgress', { value: 'abc' }),
         'TypeError: performAccessibilityAction: arguments.value: expected a finite number, got "abc"');
  assert('setText 没给 text 抛 TypeError', perform('setText', {}),
         'TypeError: performAccessibilityAction: arguments.text is required for "setText"');
  assert('setText 的 text 写 null 可以（空串）', thrown(() => free.performAccessibilityAction('setText', { text: null })), 'InvalidStateError');
  assert('setSelection 只给 start 抛 TypeError', perform('setSelection', { start: 1 }),
         'TypeError: performAccessibilityAction: arguments.start and arguments.end are both given or both left out');
  assert('setSelection 的 start 大于 end 抛 RangeError', perform('setSelection', { start: 3, end: 1 }),
         'RangeError: performAccessibilityAction: start 3 is after end 1');
  assert('setSelection 的下标是负数抛 RangeError', perform('setSelection', { start: -1, end: 2 }),
         'RangeError: performAccessibilityAction: -1, 2 has a negative index');
  assert('setSelection 不带参数可以（去掉选区）', thrown(() => free.performAccessibilityAction('setSelection')), 'InvalidStateError');
  assert('scrollToPosition 没给 row 抛 TypeError', perform('scrollToPosition', { column: 1 }),
         'TypeError: performAccessibilityAction: arguments.row is required for "scrollToPosition"');
  assert('scrollToPosition 的 row 是负数抛 RangeError', perform('scrollToPosition', { row: -1 }),
         'RangeError: performAccessibilityAction: arguments.row: -1 is negative');
  assert('moveWindow 没给 y 抛 TypeError', perform('moveWindow', { x: 1 }),
         'TypeError: performAccessibilityAction: arguments.y is required for "moveWindow"');
  assert('按粒度移动没给 granularity 抛 TypeError', perform('nextAtMovementGranularity', {}),
         'TypeError: performAccessibilityAction: arguments.granularity is required for "nextAtMovementGranularity"');
  assert('granularity 写错抛 TypeError，列出全部名字', perform('previousAtMovementGranularity', { granularity: 'letter' }),
         'TypeError: performAccessibilityAction: arguments.granularity has no value "letter"; expected one of: character / word / line / paragraph / page');
  assert('跳 HTML 元素没给 element 抛 TypeError', perform('nextHtmlElement', {}),
         'TypeError: performAccessibilityAction: arguments.element is required for "nextHtmlElement"');
  if (sdk >= 34) {
    assert('scrollInDirection 没给 direction 抛 TypeError', perform(/** @type {AccessibilityAction} */ ('scrollInDirection'), {}),
           'TypeError: performAccessibilityAction: arguments.direction is required for "scrollInDirection"');
    assert('direction 写错抛 TypeError，列出全部名字', perform(/** @type {AccessibilityAction} */ ('scrollInDirection'), { direction: 'top' }),
           'TypeError: performAccessibilityAction: arguments.direction has no value "top"; expected one of: backward / forward / left / up / right / down');
  }
  assert('pressAndHold 的 duration 是负数抛 RangeError', perform('pressAndHold', { duration: -5 }),
         'RangeError: performAccessibilityAction: arguments.duration: -5 is negative');
  if (sdk >= 35) {
    assert('滚动的 amount 是负数抛 RangeError', perform('scrollForward', { amount: -1 }),
           'RangeError: performAccessibilityAction: arguments.amount: -1 is negative');
  }

  // ===== Attached =====
  const root = new LinearLayout();
  root.orientation = 'vertical';
  /** @param {View} v @param {string} desc */
  const add = (v, desc) => {
    v.contentDescription = desc;
    v.layout = { width: 40, height: 8 };
    root.addView(v);
    return v;
  };
  // Written while free, set when attached
  const described = add(new View(), 'described');
  described.accessibilityRoleDescription = '标签页';
  const slider = add(new View(), 'slider');
  slider.accessibilityRole = 'slider';
  slider.accessibilityRangeInfo = { type: 'int', min: 0, max: 10, current: 3 };
  slider.accessibilityActions = [{ action: 'setProgress' }];
  const list = add(new LinearLayout(), 'collection');
  list.accessibilityCollectionInfo = { rowCount: 2, columnCount: 1, selectionMode: 'single' };
  const item = add(new View(), 'item');
  item.accessibilityCollectionItemInfo = { rowIndex: 1 };
  const picked = add(new View(), 'picked');
  picked.isSelected = true;
  const expandable = add(new View(), 'expandable');
  if (sdk >= 36) /** @type {any} */ (expandable).accessibilityExpanded = 'partial';
  // Clickable and long-clickable (a listener makes it so); the click action is removed
  let clicks = 0;
  const noClick = add(new View(), 'no-click');
  noClick.addEventListener('click', () => { clicks++; });
  noClick.isLongClickable = true;
  noClick.accessibilityActions = [{ action: 'click', remove: true }];
  const plainClick = add(new View(), 'plain-click');
  plainClick.addEventListener('click', () => {});
  // A selected parent: the child takes it only once both are attached natively and the parent is
  // written then
  const tab = /** @type {LinearLayout} */ (add(new LinearLayout(), 'tab'));
  const tabLabel = new View();
  tabLabel.contentDescription = 'tab-label';
  tabLabel.layout = { width: 20, height: 4 };
  tab.addView(tabLabel);
  // A scroll view with more content than fits: the system makes it scrollable
  const scroller = new ScrollView();
  scroller.contentDescription = 'scroller';
  scroller.layout = { width: 40, height: 20 };
  const scrollerContent = new LinearLayout();
  scrollerContent.orientation = 'vertical';
  const tall = new View();
  tall.layout = { width: 40, height: 200 };
  scrollerContent.addView(tall);
  scroller.contentView = scrollerContent;
  root.addView(scroller);
  assert('挂上时设到原生没有警告', warnings(() => { activity.contentView = root; }), '');
  await settle();
  let nodes = await uiNodes();
  assert('读屏树：自由时写的 isSelected 设上了', flagOf(nodes, 'picked', 'selected'), true);
  assert('读屏树：没写 isSelected 的不是选中的', flagOf(nodes, 'described', 'selected'), false);
  assert('读屏树：能点的视图默认 clickable', flagOf(nodes, 'plain-click', 'clickable'), true);
  assert('读屏树：去掉 click 之后不是 clickable', flagOf(nodes, 'no-click', 'clickable'), false);
  assert('读屏树：没去掉的 longClick 还是 long-clickable', flagOf(nodes, 'no-click', 'longClickable'), true);
  assert('读屏树：内容比它高的 ScrollView 是 scrollable', flagOf(nodes, 'scroller', 'scrollable'), true);

  // isSelected while attached: reads native; a parent passes it down to its native children
  assert('挂着时 isSelected 读原生', picked.isSelected, true);
  tab.isSelected = true;
  assert('挂着时写父视图，子视图跟着变（读原生）', tabLabel.isSelected, true);
  // Removing the rest while attached
  noClick.accessibilityActions = [{ action: 'click', remove: true }, { action: 'longClick', remove: true }];
  scroller.accessibilityActions = ['scrollForward', 'scrollBackward', 'scrollDown', 'scrollUp', 'scrollToPosition']
    .map((name) => ({ action: /** @type {AccessibilityAction} */ (name), remove: true }));
  picked.isSelected = false;
  await settle();
  nodes = await uiNodes();
  assert('读屏树：挂着时写的子视图跟着选中', flagOf(nodes, 'tab-label', 'selected'), true);
  assert('读屏树：挂着时去掉 longClick', flagOf(nodes, 'no-click', 'longClickable'), false);
  assert('读屏树：滚动的操作都去掉之后不是 scrollable', flagOf(nodes, 'scroller', 'scrollable'), false);
  assert('读屏树：挂着时写 isSelected = false', flagOf(nodes, 'picked', 'selected'), false);
  // Removed only from what the screen reader is offered: JS can still do it
  assert('去掉了 click，JS 照样能 performAccessibilityAction("click")', noClick.performAccessibilityAction('click'), true);
  assert('去掉了 click，click 照样来', await waitFor(() => clicks === 1, 2000), true);
  // Written while attached: no warning, no throw
  assert('挂着时改角色描述、范围、集合没有警告', warnings(() => {
    described.accessibilityRoleDescription = '链接';
    slider.accessibilityRangeInfo = { type: 'int', min: 0, max: 10, current: 7 };
    list.accessibilityCollectionInfo = { rowCount: 3, columnCount: 1 };
    item.accessibilityCollectionItemInfo = { rowIndex: 2, rowTitle: '三月' };
    if (sdk >= 36) /** @type {any} */ (expandable).accessibilityExpanded = true;
    if (sdk >= 36) slider.accessibilityRangeInfo = { type: 'indeterminate' };
  }), '');

  // ===== performAccessibilityAction with arguments: through native and back =====
  /** @type {AccessibilityActionEvent[]} */
  const seen = [];
  let cancelRoundTrip = false;
  const target = add(new View(), 'target');
  target.addEventListener('accessibilityaction', (e) => {
    seen.push(e);
    if (cancelRoundTrip) e.preventDefault();
  });
  /**
   * Does the action and gives back the arguments the event carried (as JSON), or '没有事件'
   * @param {AccessibilityAction} action @param {object} [args]
   */
  const roundTrip = (action, args) => {
    seen.length = 0;
    cancelRoundTrip = true;
    try {
      /** @type {any} */ (target).performAccessibilityAction(action, args);
    } finally {
      cancelRoundTrip = false;
    }
    return seen.length === 0 ? '没有事件' : json(seen[0].arguments);
  };
  assert('不带参数的操作：arguments 是 null', roundTrip('click'), 'null');
  assert('setProgress：value', roundTrip('setProgress', { value: 42.5 }), json({ value: 42.5 }));
  assert('setText：text', roundTrip('setText', { text: '你好' }), json({ text: '你好' }));
  assert('setText：text 写 null 是空串', roundTrip('setText', { text: null }), json({ text: '' }));
  assert('setSelection：start、end', roundTrip('setSelection', { start: 1, end: 3 }), json({ start: 1, end: 3 }));
  assert('setSelection：不带参数是两个 null', roundTrip('setSelection'), json({ start: null, end: null }));
  assert('scrollToPosition：只给 row', roundTrip('scrollToPosition', { row: 4 }), json({ row: 4, column: null }));
  assert('scrollToPosition：row、column', roundTrip('scrollToPosition', { row: 4, column: 2 }), json({ row: 4, column: 2 }));
  seen.length = 0;
  target.performAccessibilityAction('moveWindow', { x: 8, y: 16 });
  const moved = seen.length === 0 ? null : /** @type {any} */ (seen[0].arguments);
  assert('moveWindow：x、y 按 dp 来回（换成像素时取整，差不到 1）',
         moved !== null && Math.abs(moved.x - 8) < 1 && Math.abs(moved.y - 16) < 1, true);
  assert('按粒度移动：granularity，extendSelection 默认 false',
         roundTrip('nextAtMovementGranularity', { granularity: 'word' }), json({ granularity: 'word', extendSelection: false }));
  assert('按粒度移动：extendSelection',
         roundTrip('previousAtMovementGranularity', { granularity: 'paragraph', extendSelection: true }),
         json({ granularity: 'paragraph', extendSelection: true }));
  assert('跳 HTML 元素：element', roundTrip('previousHtmlElement', { element: 'BUTTON' }), json({ element: 'BUTTON' }));
  if (sdk >= 34) {
    assert('scrollInDirection：direction', roundTrip(/** @type {AccessibilityAction} */ ('scrollInDirection'), { direction: 'down' }),
           json({ direction: 'down' }));
  }
  assert('pressAndHold：duration', roundTrip('pressAndHold', { duration: 500 }), json({ duration: 500 }));
  assert('pressAndHold：不带参数是 null', roundTrip('pressAndHold'), json({ duration: null }));
  if (sdk >= 35) {
    assert('滚动：amount', roundTrip('scrollForward', { amount: 0.5 }), json({ amount: 0.5 }));
    assert('滚动：不带参数是 null', roundTrip('scrollDown'), json({ amount: null }));
  } else {
    assert('Android 15 以前滚动不带参数', roundTrip('scrollForward', { amount: 0.5 }), 'null');
  }
  assert('事件的 arguments 是冻结的', seen.length > 0 && Object.isFrozen(seen[0].arguments), true);

  // A slider made of a view: the listener moves the value and cancels (handled)
  slider.accessibilityRangeInfo = { type: 'int', min: 0, max: 10, current: 3 };
  slider.addEventListener('accessibilityaction', (e) => {
    const ev = /** @type {AccessibilityActionEvent} */ (e);
    if (ev.action !== 'setProgress' || ev.arguments === null) return;
    const range = slider.accessibilityRangeInfo;
    if (range === null || range.type === 'indeterminate') return;
    slider.accessibilityRangeInfo = { ...range, current: Number(ev.arguments.value) };
    ev.preventDefault();
  });
  assert('滑块：取消了 setProgress 返回 true', slider.performAccessibilityAction('setProgress', { value: 6 }), true);
  assert('滑块：监听器里改的值调用返回后还在', slider.accessibilityRangeInfo?.current, 6);
  assert('没人处理的 setProgress 返回 false', target.performAccessibilityAction('setProgress', { value: 1 }), false);

  // The system's default for text: an EditText sets its text and selection
  const field = /** @type {EditText} */ (add(new EditText(), 'field'));
  assert('输入框：setText 返回 true', field.performAccessibilityAction('setText', { text: 'abcdef' }), true);
  assert('输入框：setText 改了内容', field.text, 'abcdef');
  assert('输入框：setSelection 返回 true', field.performAccessibilityAction('setSelection', { start: 1, end: 3 }), true);
  assert('输入框：setSelection 改了选区', json(field.selection), json({ start: 1, end: 3 }));
  const label = /** @type {TextView} */ (add(new TextView(), 'label'));
  label.text = '不能改';
  assert('不能编辑的 TextView：setText 返回 false', label.performAccessibilityAction('setText', { text: '改了' }), false);
  assert('不能编辑的 TextView：内容不变', label.text, '不能改');

  // Cells of a list: what bindview writes reaches native
  const cells = new RecyclerView();
  cells.layoutManager = new LinearLayoutManager();
  cells.layout = { width: 'matchParent', height: 60 };
  cells.accessibilityCollectionInfo = { rowCount: 2, columnCount: 1 };
  cells.addEventListener('createview', (e) => {
    const cell = new TextView();
    cell.layout = { width: 'matchParent', height: 20 };
    e.view = cell;
  });
  cells.addEventListener('bindview', (e) => {
    const cell = /** @type {TextView} */ (e.view);
    cell.text = '格子 ' + e.id;
    cell.contentDescription = 'cell-' + e.id;
    cell.accessibilityCollectionItemInfo = { rowIndex: e.position };
    cell.isSelected = e.id === 'b';
  });
  cells.items = ['a', 'b'];
  root.addView(cells);
  await settle();
  nodes = await uiNodes();
  assert('读屏树：格子在 bindview 里写的 isSelected 设上了',
         flagOf(nodes, 'cell-a', 'selected') + ',' + flagOf(nodes, 'cell-b', 'selected'), 'false,true');
  root.removeView(cells);

  // Taken down: isSelected is read back into JS (the child took it from the parent natively)
  activity.contentView = null;
  assert('拿下来之后子视图读回原生的 isSelected', tabLabel.isSelected, true);
  assert('拿下来之后父视图的 isSelected 还在', tab.isSelected, true);
  assert('拿下来之后别的状态还在', described.accessibilityRoleDescription, '链接');
  assert('拿下来之后 performAccessibilityAction 抛 InvalidStateError',
         thrown(() => target.performAccessibilityAction('setProgress', { value: 1 })), 'InvalidStateError');
  // Put back: what was read back is set again
  activity.contentView = root;
  await settle();
  nodes = await uiNodes();
  assert('放回去之后子视图还是选中的', flagOf(nodes, 'tab-label', 'selected'), true);
  activity.contentView = null;
}
