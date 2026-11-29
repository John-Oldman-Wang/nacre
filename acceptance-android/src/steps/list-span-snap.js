// The second step of lists: how many spans an item takes in a grid
// (GridLayoutManager.spanSizes), the kinds that span all columns in a staggered grid
// (StaggeredGridLayoutManager.fullSpanViewTypes), where it stops after release (RecyclerView.snap,
// snapPosition).
//
// As decided for the list step: layout answers that vary by item are given per viewType and are
// state, rather than asking JS for each item; snap is one state on the list ('none' / 'center' /
// 'page'), and the SnapHelper family is not bound.
//
// This phone (Pixel 6) is 420 dpi, 1 dp = 2.625 pixels; all lengths are multiples of 8.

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
 * Runs fn and collects the warnings logged meanwhile, joined with ' | '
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
 * Waits until check() is true, for at most ms milliseconds. A check that throws counts as false
 * @param {() => boolean} check
 * @param {number} ms
 */
async function until(check, ms) {
  const safe = () => { try { return check(); } catch { return false; } };
  const start = Date.now();
  while (!safe() && Date.now() - start < ms) await sleep(20);
  return safe();
}

/** @param {unknown} a @param {number} b @param {number} tolerance */
const near = (a, b, tolerance) => typeof a === 'number' && Math.abs(a - b) <= tolerance;

const ROW = 64;
const TOP = 128;

/** @param {import("../main.js").StepContext} ctx */
export async function stepListSpanSnap(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  /** @type {any} */
  const g = globalThis;
  /** @type {any} */
  let bad;

  // ===== Grid: spanSizes (free) =====
  console.log('  --- 列表 2a：网格里一项占几格 ---');
  const grid = new g.GridLayoutManager({ spanCount: 3 });
  assert('spanSizes 默认是空对象', JSON.stringify(grid.spanSizes), '{}');
  assert('spanSizes 读出来是冻结的', Object.isFrozen(grid.spanSizes), true);
  assert('spanSizes 没再写时每次读是同一个', grid.spanSizes === grid.spanSizes, true);
  const written = { header: 3, wide: '2' };
  grid.spanSizes = written;
  assert('spanSizes 写读：照 Number() 转', JSON.stringify(grid.spanSizes), '{"header":3,"wide":2}');
  assert('spanSizes 读回的是拷贝', grid.spanSizes !== written, true);
  written.header = 1;
  assert('写进去之后再改原来的对象，spanSizes 不变', grid.spanSizes.header, 3);
  grid.spanSizes = { big: 2.7 };
  assert('spanSizes 的值向零取整', grid.spanSizes.big, 2);
  grid.spanSizes = { huge: 9 };
  assert('比 spanCount 大的照样收（排的时候按占满一行算）', grid.spanSizes.huge, 9);
  const keptSizes = grid.spanSizes;
  for (const [label, value] of /** @type {[string, any][]} */ ([
    ['null', null], ['字符串', 'abc'], ['数', 3], ['值是 abc', { x: 'abc' }], ['值是 NaN', { x: NaN }],
  ])) {
    assert('spanSizes 写' + label + '抛 TypeError', thrown(() => { grid.spanSizes = value; }), 'TypeError');
  }
  assert('spanSizes 的值是 0 抛 RangeError', thrown(() => { grid.spanSizes = { x: 0 }; }), 'RangeError');
  assert('spanSizes 的值是负数抛 RangeError', thrown(() => { grid.spanSizes = { x: -1 }; }), 'RangeError');
  assert('写错之后 spanSizes 不变', grid.spanSizes === keptSizes, true);
  const grid2 = new g.GridLayoutManager({ spanCount: 4, spanSizes: { header: 4 } });
  assert('构造时给 spanSizes', grid2.spanSizes.header, 4);
  assert('构造时 spanSizes 的值是 0 抛 RangeError',
         thrown(() => new g.GridLayoutManager({ spanCount: 2, spanSizes: { x: 0 } })), 'RangeError');
  assert('构造时 spanSizes 不是对象抛 TypeError',
         thrown(() => new g.GridLayoutManager({ spanCount: 2, spanSizes: 'x' })), 'TypeError');
  for (const name of ['spanSizeLookup', 'setSpanSizeLookup', 'getSpanSizeLookup', 'isUsingSpansToEstimateScrollbarDimensions']) {
    assert('GridLayoutManager 没有 ' + name, name in grid, false);
  }

  // ===== Staggered grid: fullSpanViewTypes (free) =====
  console.log('  --- 列表 2a：瀑布流里横跨所有列 ---');
  const stag = new g.StaggeredGridLayoutManager({ spanCount: 2 });
  assert('fullSpanViewTypes 默认是空数组', Array.isArray(stag.fullSpanViewTypes) && stag.fullSpanViewTypes.length === 0, true);
  assert('fullSpanViewTypes 读出来是冻结的', Object.isFrozen(stag.fullSpanViewTypes), true);
  const types = ['header', 7];
  stag.fullSpanViewTypes = types;
  assert('fullSpanViewTypes 写读：照 String() 转', stag.fullSpanViewTypes.join(','), 'header,7');
  assert('fullSpanViewTypes 读回的是拷贝', stag.fullSpanViewTypes !== types, true);
  stag.fullSpanViewTypes = new Set(['a']);
  assert('fullSpanViewTypes 收能迭代的对象', stag.fullSpanViewTypes.join(','), 'a');
  for (const [label, value] of /** @type {[string, any][]} */ ([['null', null], ['字符串', 'header'], ['数', 5]])) {
    assert('fullSpanViewTypes 写' + label + '抛 TypeError', thrown(() => { stag.fullSpanViewTypes = value; }), 'TypeError');
  }
  assert('写错之后 fullSpanViewTypes 不变', stag.fullSpanViewTypes.join(','), 'a');
  assert('构造时给 fullSpanViewTypes',
         new g.StaggeredGridLayoutManager({ spanCount: 2, fullSpanViewTypes: ['h'] }).fullSpanViewTypes.join(','), 'h');
  assert('构造时 fullSpanViewTypes 不是数组抛 TypeError',
         thrown(() => new g.StaggeredGridLayoutManager({ spanCount: 2, fullSpanViewTypes: 'h' })), 'TypeError');
  assert('StaggeredGridLayoutManager 没有 setFullSpan', 'setFullSpan' in stag || 'fullSpan' in stag, false);

  // ===== snap (free) =====
  console.log('  --- 列表 2a：停的方式 ---');
  /** @type {any} */
  const free = new g.RecyclerView();
  assert("snap 默认 'none'", free.snap, 'none');
  free.snap = 'page';
  assert('snap 写读', free.snap, 'page');
  const snapWarn = warnings(() => { free.snap = 'pager'; });
  assert('snap 写错的名字打警告，列出全部可选值',
         snapWarn.includes('"pager"') && snapWarn.includes('none / center / page'), true);
  assert('写错之后 snap 不变', free.snap, 'page');
  assert('snapPosition 自由时是 null', free.snapPosition, null);
  for (const name of ['snapHelper', 'attachToRecyclerView', 'findSnapView', 'setOnFlingListener', 'onFlingListener']) {
    assert('RecyclerView 没有 ' + name, name in free, false);
  }

  // ===== Attached: grid =====
  console.log('  --- 列表 2a：挂上 ---');
  /** @type {any} */
  const rv = new g.RecyclerView();
  rv.paddingTop = TOP;
  /** @type {any[]} */
  const created = [];
  rv.addEventListener('createview', (/** @type {any} */ e) => {
    const cell = new TextView();
    cell.layout = e.viewType === 'page' ? { width: 'matchParent', height: 'matchParent' }
                                        : { width: 'matchParent', height: e.viewType === 'tall' ? 2 * ROW : ROW };
    e.view = cell;
    created.push(cell);
  });
  rv.addEventListener('bindview', (/** @type {any} */ e) => { e.view.text = 'cell ' + String(e.id); });
  // A header, 6 ordinary items, a header, 6 ordinary items, …
  /** @type {{ id: string, viewType: string }[]} */
  const sectioned = [];
  for (let s = 0; s < 6; s++) {
    sectioned.push({ id: 'h' + s, viewType: 'header' });
    for (let i = 0; i < 6; i++) sectioned.push({ id: 's' + s + 'i' + i, viewType: 'default' });
  }
  const sized = new g.GridLayoutManager({ spanCount: 3, spanSizes: { header: 3 } });
  rv.layoutManager = sized;
  rv.items = sectioned;
  activity.contentView = rv;
  assert('网格排好', await until(() => rv.viewAt(8) !== null, 3000), true);
  await sleep(200);
  const width = rv.frame === null ? 0 : rv.frame.width;
  const f = (/** @type {number} */ p) => rv.viewAt(p).frame;
  assert('标题占满一行', near(f(0).width, width, 0.01) && f(0).x === 0, true);
  assert('标题下面一行三格', f(1).y === f(2).y && f(2).y === f(3).y && near(f(1).y, f(0).y + ROW, 0.01), true);
  assert('普通的一格三分之一宽', near(f(1).width, width / 3, 1), true);
  assert('下一个标题从新的一行开头、占满一行', f(7).x === 0 && near(f(7).width, width, 0.01) && f(7).y > f(6).y, true);

  sized.spanSizes = { header: 2 };
  assert('挂着时改 spanSizes：标题占两格',
         await until(() => near(f(0).width, width * 2 / 3, 1) && f(1).y === f(0).y && near(f(1).x, width * 2 / 3, 1), 3000), true);
  sized.spanSizes = { header: 9 };
  assert('比 spanCount 大：按占满一行排，不崩', await until(() => near(f(0).width, width, 0.01) && f(1).y > f(0).y, 3000), true);
  sized.spanCount = 2;
  assert('spanCount 改小之后还是占满一行', await until(() => near(f(0).width, width, 0.01) && near(f(1).width, width / 2, 1), 3000), true);

  // ===== Attached: staggered grid =====
  const sglm = new g.StaggeredGridLayoutManager({ spanCount: 2, fullSpanViewTypes: ['header'] });
  rv.items = sectioned.map((item, i) => (item.viewType === 'header' ? item : { id: item.id, viewType: i % 3 === 0 ? 'tall' : 'default' }));
  rv.layoutManager = sglm;
  assert('瀑布流：标题横跨两列', await until(() => rv.viewAt(0) !== null && near(f(0).width, width, 0.01) && rv.viewAt(2) !== null, 3000), true);
  assert('瀑布流：标题下面分两列', near(f(1).width, width / 2, 1) && f(1).x !== f(2).x, true);
  assert('瀑布流：标题下面那一项在标题下面', f(1).y >= f(0).y + ROW - 0.01, true);
  sglm.fullSpanViewTypes = [];
  assert('挂着时改 fullSpanViewTypes：标题只占一列',
         await until(() => rv.viewAt(0) !== null && near(f(0).width, width / 2, 1), 3000), true);
  sglm.fullSpanViewTypes = ['header'];
  assert('改回来：标题又横跨两列', await until(() => rv.viewAt(0) !== null && near(f(0).width, width, 0.01), 3000), true);

  // ===== snap: page by page =====
  console.log('  --- 列表 2a：翻页 ---');
  rv.layoutManager = new g.LinearLayoutManager({ orientation: 'horizontal' });
  rv.paddingTop = 0;
  rv.items = Array.from({ length: 10 }, (_, i) => ({ id: 'p' + i, viewType: 'page' }));
  rv.snap = 'page';
  assert('翻页：第 0 页排好', await until(() => rv.viewAt(0) !== null && rv.viewAt(0).text === 'cell p0', 3000), true);
  assert("snap 是 'page' 时 snapPosition 是 0", rv.snapPosition, 0);
  // The finger swipes left a short way (less than half a page), fast: flings to the next page and
  // stops at the start of the page
  console.log('[acceptance] swipe -400 0 cell p0');
  assert('手指往左甩一下：翻到第 1 页、停正',
         await until(() => rv.scrollState === 'idle' && rv.snapPosition === 1 && rv.viewAt(1) !== null &&
                           near(f(1).x, 0, 0.01), 15000), true);
  // Animated scroll by 30% of a page: when it stops it springs back to this page
  rv.smoothScrollBy(width * 0.3, 0);
  await until(() => rv.scrollState !== 'idle', 1000);
  assert('滚三成页松开：弹回这一页、停正',
         await until(() => rv.scrollState === 'idle' && rv.snapPosition === 1 && near(f(1).x, 0, 0.01), 3000), true);
  // Animated scroll by 70% of a page: stops at the next page
  rv.smoothScrollBy(width * 0.7, 0);
  await until(() => rv.scrollState !== 'idle', 1000);
  assert('滚七成页松开：停到下一页',
         await until(() => rv.scrollState === 'idle' && rv.snapPosition === 2 && near(f(2).x, 0, 0.01), 3000), true);

  // ===== snap: stop in the center =====
  console.log('  --- 列表 2a：停在中间 ---');
  rv.snap = 'center';
  rv.layoutManager = new g.LinearLayoutManager();
  rv.paddingTop = TOP;
  rv.items = Array.from({ length: 60 }, (_, i) => 'c' + i);
  assert('竖着排好', await until(() => rv.viewAt(3) !== null, 3000), true);
  const frame = rv.frame;
  const middle = frame === null ? 0 : TOP + (frame.height - TOP) / 2;
  rv.smoothScrollBy(0, 5 * ROW + 20);
  await until(() => rv.scrollState !== 'idle', 1000);
  assert('停下来时有一格的中线对着列表的中线',
         await until(() => {
           if (rv.scrollState !== 'idle' || rv.snapPosition === null) return false;
           const cell = rv.viewAt(rv.snapPosition);
           return cell !== null && near(cell.frame.y + ROW / 2, middle, 1);
         }, 3000), true);
  rv.snap = 'none';
  assert("snap 改成 'none'：snapPosition 是 null", rv.snapPosition, null);
  const before = rv.verticalScrollOffset;
  rv.smoothScrollBy(0, 20);
  await until(() => rv.scrollState !== 'idle', 1000);
  await until(() => rv.scrollState === 'idle', 3000);
  assert("snap 是 'none'：停在滚到的地方", near(rv.verticalScrollOffset, before + 20, 1), true);

  activity.contentView = null;
  assert('拿下来之后 snapPosition 是 null', rv.snapPosition, null);
}
