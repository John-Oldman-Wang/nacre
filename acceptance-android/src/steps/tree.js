// View basics: free and attached, the tree, padding, orientation.
//
// Views are free when created and belong to no activity; they are attached only once put into an
// activity's tree (written to contentView, or added to an attached parent), and become free again
// when detached. The tree is kept in JS: free views can be assembled together. State (text,
// padding, orientation) has JS as its source of truth, can be written and read while free, and is
// set on the native side only when attached; lengths are dp.
//
// On the pixel side the basics have no members that can read anything, so this borrows the layout
// group's frame (the laid-out position and size in dp: native pixels divided by the activity's
// density, with the expected values computed the same way). The density comes from the App layer's
// configuration.density (how many pixels 1 dp is).
//
// The last part changes the phone's display density: it logs "[acceptance] density 560", which
// android/scripts/run-device.sh applies with adb shell wm density, and "density restore" restores
// it; it is also restored when the script exits (including after a failure midway).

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

// dp to pixels: rounded (symmetric for positive and negative), at least 1 pixel if not 0
/** @param {number} dp @param {number} density */
function px(dp, density) {
  const n = Math.round(Math.abs(dp) * density);
  return Math.sign(dp) * (dp !== 0 && n === 0 ? 1 : n);
}

/** @param {Activity} activity An attached activity: its density is known */
const densityOf = (activity) => /** @type {number} */ (activity.configuration.density);

/**
 * Waits until the activity's density becomes dpi, for at most ms milliseconds. true if it did
 * @param {Activity} activity @param {number} dpi @param {number} ms
 */
async function waitForDensity(activity, dpi, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (activity.configuration.density === dpi / 160) return true;
    await sleep(200);
  }
  return false;
}

/** The layout group's frame: the laid-out height in dp; null if not laid out yet @param {View} v */
const frameHeight = (v) => { const f = /** @type {any} */ (v).frame; return f === null ? null : f.height; };
/** @param {View} v */
const frameWidth = (v) => { const f = /** @type {any} */ (v).frame; return f === null ? null : f.width; };

/** @param {import("../main.js").StepContext} ctx */
export async function stepTree(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  console.log('  --- 基础：自由和挂上、树、内边距、方向 ---');

  // Name the views so the order of children can be printed
  /** @type {Map<View, string>} */
  const names = new Map();
  /** @param {View} v @param {string} name */
  const named = (v, name) => { names.set(v, name); return v; };
  /** @param {readonly View[]} list */
  const order = (list) => list.map((v) => names.get(v) || '?').join(',');

  // ===== Free views =====
  const root = /** @type {LinearLayout} */ (named(new LinearLayout(), 'root'));
  const a = named(new TextView(), 'a');
  const b = named(new View(), 'b');
  const c = /** @type {LinearLayout} */ (named(new LinearLayout(), 'c'));
  const d = /** @type {LinearLayout} */ (named(new LinearLayout(), 'd'));
  assert('自由的视图 activity 是 null', a.activity, null);
  assert('自由的视图 parent 是 null', a.parent, null);
  assert('新建的布局 children 是空数组', Array.isArray(root.children) && root.children.length === 0, true);
  assert('children 是冻结的', Object.isFrozen(root.children), true);
  assert('树没变时 children 读两次是同一个数组', root.children === root.children, true);
  assert('children 不能写', thrown(() => { /** @type {any} */ (root).children = []; }), 'TypeError');
  assert('activity 不能写', thrown(() => { /** @type {any} */ (a).activity = activity; }), 'TypeError');
  assert('parent 不能写', thrown(() => { /** @type {any} */ (a).parent = root; }), 'TypeError');

  // ===== addView =====
  root.addView(a);
  const snapshot = root.children;
  root.addView(b);
  assert('addView 加到最后', order(root.children), 'a,b');
  assert('树变了 children 换了一个新数组', root.children !== snapshot, true);
  assert('旧的那个数组不跟着变（快照）', order(snapshot), 'a');
  assert('子视图的 parent 是父视图', a.parent === root && b.parent === root, true);
  assert('自由的视图之间搭的树还是自由的', a.activity, null);
  root.addView(c, { index: 0 });
  assert('addView 带 index 插到那个位置', order(root.children), 'c,a,b');
  root.addView(b, { index: 0 });
  assert('同一个父视图里再加一次是挪位置（index 是挪完之后排第几）', order(root.children), 'b,c,a');
  root.addView(b, { index: 2 });
  assert('挪到最后', order(root.children), 'c,a,b');
  root.addView(b);
  assert('不带 index 再加一次是挪到最后（已经在最后，不变）', order(root.children), 'c,a,b');
  root.addView(a, /** @type {any} */ (null));
  assert('options 是 null 当成空的：挪到最后', order(root.children), 'c,b,a');
  root.addView(a, { index: /** @type {any} */ ('1') });
  assert('index 是字符串按 Number() 转', order(root.children), 'c,a,b');
  root.addView(a, { index: 2.9 });
  assert('index 向零取整', order(root.children), 'c,b,a');
  root.addView(a, { index: undefined });
  assert('index 是 undefined 当成没给', order(root.children), 'c,b,a');

  assert('index 是负数抛 RangeError', thrown(() => root.addView(d, { index: -1 })), 'RangeError');
  assert('加一个新的，index 超过个数抛 RangeError', thrown(() => root.addView(d, { index: 4 })), 'RangeError');
  assert('加一个新的，index 等于个数是加到最后（不抛）', thrown(() => root.addView(d, { index: 3 })), '没抛');
  assert('加到最后了', order(root.children), 'c,b,a,d');
  assert('挪一个已经在里面的，index 超过挪完的个数 - 1 抛 RangeError',
         thrown(() => root.addView(a, { index: 4 })), 'RangeError');
  assert('index 是 NaN 抛 TypeError', thrown(() => root.addView(a, { index: NaN })), 'TypeError');
  assert('index 是 Infinity 抛 TypeError', thrown(() => root.addView(a, { index: Infinity })), 'TypeError');
  assert('抛了之后树不变', order(root.children), 'c,b,a,d');
  assert('addView 不是视图抛 TypeError', thrown(() => root.addView(/** @type {any} */ ('x'))), 'TypeError');
  assert('addView 页面抛 TypeError', thrown(() => root.addView(/** @type {any} */ (activity))), 'TypeError');
  assert('addView 不给参数抛 TypeError', thrown(() => /** @type {any} */ (root).addView()), 'TypeError');

  // Changing parents: moved over
  c.addView(d);
  assert('加到别的父视图下是移过来：原来的父视图里没了', order(root.children), 'c,b,a');
  assert('新的父视图里有了', order(c.children), 'd');
  assert('parent 跟着变', d.parent === c, true);

  // Cycles
  assert('加自己抛 HierarchyRequestError', thrown(() => root.addView(root)), 'HierarchyRequestError');
  assert('HierarchyRequestError 是 DOMException', thrownDOMException(() => root.addView(root)), true);
  assert('加自己的父视图抛 HierarchyRequestError', thrown(() => c.addView(root)), 'HierarchyRequestError');
  assert('加隔了几层的祖先抛 HierarchyRequestError', thrown(() => d.addView(root)), 'HierarchyRequestError');
  assert('成环被拒之后树不变', order(root.children) + '/' + order(c.children) + '/' + order(d.children), 'c,b,a/d/');
  assert('成环被拒之后 parent 不变', root.parent === null && d.parent === c, true);

  // ===== removeView, removeAllViews =====
  root.removeView(b);
  assert('removeView 拿掉了', order(root.children), 'c,a');
  assert('拿掉的 parent 是 null', b.parent, null);
  assert('不是子视图的 removeView 抛 NotFoundError', thrown(() => root.removeView(b)), 'NotFoundError');
  assert('NotFoundError 是 DOMException', thrownDOMException(() => root.removeView(b)), true);
  assert('孙子视图不是子视图：NotFoundError', thrown(() => root.removeView(d)), 'NotFoundError');
  assert('removeView 不是视图抛 TypeError', thrown(() => root.removeView(/** @type {any} */ ({}))), 'TypeError');
  root.removeAllViews();
  assert('removeAllViews 之后 children 是空的', root.children.length, 0);
  assert('removeAllViews 之后原来的子视图 parent 是 null', a.parent === null && c.parent === null, true);
  assert('removeAllViews 不动孙子辈', d.parent === c, true);

  // ===== Padding: four dp properties =====
  const p = new LinearLayout();
  assert('四个内边距默认都是 0',
         [p.paddingTop, p.paddingBottom, p.paddingStart, p.paddingEnd].join(','), '0,0,0,0');
  p.paddingTop = 12.5;
  assert('paddingTop 写小数读回原样（dp，不取整）', p.paddingTop, 12.5);
  p.paddingStart = /** @type {any} */ ('8');
  assert('字符串按 Number() 转', p.paddingStart, 8);
  p.paddingEnd = /** @type {any} */ (null);
  assert('null 按 Number() 转成 0', p.paddingEnd, 0);
  p.paddingBottom = -4;
  assert('负数照收（Android 允许）', p.paddingBottom, -4);
  assert('NaN 抛 TypeError', thrown(() => { p.paddingTop = NaN; }), 'TypeError');
  assert('Infinity 抛 TypeError', thrown(() => { p.paddingTop = Infinity; }), 'TypeError');
  assert('undefined 抛 TypeError', thrown(() => { p.paddingTop = /** @type {any} */ (undefined); }), 'TypeError');
  assert('抛了之后值不变', p.paddingTop, 12.5);
  assert('没有 paddingLeft（水平方向只有 start / end）', 'paddingLeft' in p, false);
  assert('没有 paddingRight', 'paddingRight' in p, false);
  assert('没有 setPadding 了', 'setPadding' in p, false);
  assert('没有 childCount 了', 'childCount' in p, false);
  assert('没有 getChildAt 了', 'getChildAt' in p, false);

  // ===== Orientation: the enum names are handed to JS by the native side at startup, so they can
  // be checked on the spot even while free =====
  const o = new LinearLayout();
  assert('orientation 默认 horizontal', o.orientation, 'horizontal');
  o.orientation = 'vertical';
  assert('orientation 写 vertical 读回来', o.orientation, 'vertical');
  assert('orientation 写错名字：自由时就打警告',
         warnings(() => { o.orientation = /** @type {any} */ ('diagonal'); }),
         '[Nacre] orientation has no value "diagonal"; expected one of: horizontal / vertical, ignored');
  assert('写错之后值不变', o.orientation, 'vertical');
  assert('写对的不打警告', warnings(() => { o.orientation = 'horizontal'; }), '');

  // ===== Attach, detach =====
  const screen = new LinearLayout();
  screen.orientation = 'vertical';
  screen.paddingTop = 160;
  const box = new LinearLayout();
  const inner = new TextView();
  inner.text = '树里的字';
  box.addView(inner);
  screen.addView(box);
  let innerClicks = 0;
  inner.addEventListener('click', () => { innerClicks++; });

  activity.contentView = screen;
  assert('挂上之后 contentView 是它', activity.contentView === screen, true);
  assert('contentView 的 parent 是 null', screen.parent, null);
  assert('挂上之后整棵树的 activity 都是这个页面',
         screen.activity === activity && box.activity === activity && inner.activity === activity, true);
  const tap1 = nextClick(inner, 15000);
  console.log('[acceptance] tap 树里的字');
  assert('挂上之后，隔了一层的视图点得到', await tap1, true);

  // removeView: detaches, the native stand-in stays; state written while detached takes effect once
  // put back
  screen.removeView(box);
  assert('从挂着的父视图拿下来：activity 是 null', box.activity === null && inner.activity === null, true);
  assert('拿下来之后状态还读得到', inner.text, '树里的字');
  inner.text = '放回来的字';
  assert('拿下来时写的状态读回来', inner.text, '放回来的字');
  screen.addView(box);
  assert('放回挂着的父视图：又挂上了', box.activity === activity && inner.activity === activity, true);
  const tap2 = nextClick(inner, 15000);
  console.log('[acceptance] tap 放回来的字');
  assert('拿下来时写的文字放回去之后在屏幕上，监听器也还在', await tap2, true);
  assert('一共收到两次点击', innerClicks, 2);

  // A child view added while attached is attached on the spot
  const late = new TextView();
  late.text = '后加的字';
  let lateClicked = false;
  late.addEventListener('click', () => { lateClicked = true; });
  box.addView(late, { index: 0 });
  assert('加进挂着的父视图：当场挂上', late.activity, activity);
  const tap3 = nextClick(late, 15000);
  console.log('[acceptance] tap 后加的字');
  assert('后加的字点得到', await tap3, true);
  assert('它的监听器收到了', lateClicked, true);

  // Replace contentView, write null
  const other = new TextView();
  other.text = '换上来的';
  activity.contentView = other;
  assert('换 contentView：原来的内容拿下来了', screen.activity === null && inner.activity === null, true);
  assert('换上来的挂上了', other.activity, activity);
  activity.contentView = other;
  assert('写同一个什么都不变', activity.contentView === other && other.activity === activity, true);
  activity.contentView = null;
  assert('contentView 写 null：拿下来', activity.contentView === null && other.activity === null, true);
  assert('contentView 写字符串抛 TypeError',
         thrown(() => { activity.contentView = /** @type {any} */ ('x'); }), 'TypeError');
  assert('contentView 写普通对象抛 TypeError',
         thrown(() => { activity.contentView = /** @type {any} */ ({}); }), 'TypeError');
  assert('抛了之后 contentView 不变', activity.contentView, null);

  // Writing a view from elsewhere into contentView moves it over; adding contentView to another
  // parent moves it away too
  const holder = new LinearLayout();
  const moved = new TextView();
  holder.addView(moved);
  activity.contentView = moved;
  assert('父视图下的视图写进 contentView：从父视图里移出来', holder.children.length === 0 && moved.parent === null, true);
  assert('移过来之后挂上了', moved.activity, activity);
  holder.addView(moved);
  assert('contentView 加进别的父视图：页面的内容空了', activity.contentView, null);
  assert('跟着父视图变回自由', moved.activity, null);

  // ===== Pixels: once attached, dp is converted to pixels by the activity's density =====
  activity.contentView = screen;
  const density = densityOf(activity);
  const startDpi = density * 160;
  console.log('  实测：密度 ' + startDpi + ' dpi（1 dp = ' + density + ' 像素）');
  // An empty layout with only padding: in a vertical layout its height is the sum of the top and
  // bottom padding
  const pad = new LinearLayout();
  pad.paddingTop = 10;
  pad.paddingBottom = 20.5;
  screen.addView(pad);
  // The one that is detached, has the density changed, and is put back
  const away = new LinearLayout();
  away.paddingTop = 10;
  screen.addView(away);
  await sleep(300);
  assert('挂上之后内边距按密度换成像素', frameHeight(pad), (px(10, density) + px(20.5, density)) / density);
  pad.paddingTop = 30;
  await sleep(300);
  assert('挂着时写的内边距当场设到原生', frameHeight(pad), (px(30, density) + px(20.5, density)) / density);
  const tiny = new LinearLayout();
  tiny.paddingTop = 0.1;
  screen.addView(tiny);
  await sleep(300);
  assert('不是 0 的内边距至少 1 像素', frameHeight(tiny), 1 / density);
  screen.removeView(away);

  // A TextView is created with the system theme: its default padding should be 0 (if not, the
  // defaults need to be revisited).
  // One never has its padding written (the native value comes from the theme), the other has 0
  // written (all four set on the native side from the JS values); they measure the same
  const row = new LinearLayout();
  const themed = new TextView();
  themed.text = '量内边距';
  const zeroed = new TextView();
  zeroed.text = '量内边距';
  zeroed.paddingTop = 0;
  row.addView(themed);
  row.addView(zeroed);
  screen.addView(row);
  await sleep(300);
  assert('TextView 主题给的内边距是 0（宽高和四边写了 0 的一样）',
         frameWidth(themed) + 'x' + frameHeight(themed), frameWidth(zeroed) + 'x' + frameHeight(zeroed));

  // ===== Density change: dp state in attached views is reset for the new density =====
  const targetDpi = startDpi === 560 ? 480 : 560;
  console.log('[acceptance] density ' + targetDpi);
  assert('手机的显示密度改过来了', await waitForDensity(activity, targetDpi, 10000), true);
  await sleep(500);
  const density2 = densityOf(activity);
  assert('密度变了，挂着的内边距按新密度重设', frameHeight(pad), (px(30, density2) + px(20.5, density2)) / density2);
  assert('JS 里的值不变（还是 dp）', pad.paddingTop, 30);
  screen.addView(away);
  await sleep(300);
  assert('拿下来时密度变了，放回去之后按新密度设', frameHeight(away), px(10, density2) / density2);
  console.log('[acceptance] density restore');
  assert('手机的显示密度还原了', await waitForDensity(activity, startDpi, 10000), true);
  await sleep(500);
  assert('密度还原之后内边距也跟着回来', frameHeight(pad), (px(30, density) + px(20.5, density)) / density);
}
