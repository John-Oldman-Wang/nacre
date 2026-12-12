// RecyclerView ItemDecoration: item offsets (global and per viewType) and declarative solid dividers.
//
// Following the general rules for binding classes:
// - RecyclerViewItemDecoration is pure JS state, readable/writable anytime; can be added to one or
//   more RecyclerViews. Changing offsets, offsetsByViewType or divider while attached notifies
//   every attached list to invalidate and re-layout/redraw decorations.
// - Lengths are dp; colors use CSS strings (parsed by the runtime's CSS color parser).
// - Errors: wrong type throws TypeError, out of range throws RangeError; misspelled color or enum
//   name logs a warning and leaves the property unchanged in a property position, and throws
//   TypeError in the constructor.
//
// This phone (Pixel 6) is 420 dpi, 1 dp = 2.625 pixels; lengths below are multiples of 8.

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
export async function stepListDecor(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  /** @type {any} */
  let bad;

  // ===== Class & free state =====
  console.log('  --- 列表装饰：类与自由状态 ---');
  assert('RecyclerViewItemDecoration 在全局', typeof RecyclerViewItemDecoration, 'function');
  if (typeof RecyclerViewItemDecoration !== 'function') return;

  const d0 = new RecyclerViewItemDecoration();
  assert('默认 offsets 全为 0', JSON.stringify(d0.offsets), '{"left":0,"top":0,"right":0,"bottom":0}');
  assert('offsets 读出来是冻结的', Object.isFrozen(d0.offsets), true);
  assert('offsets 没改时每次读是同一个对象', d0.offsets === d0.offsets, true);
  assert('默认 offsetsByViewType 是空对象', JSON.stringify(d0.offsetsByViewType), '{}');
  assert('offsetsByViewType 读出来是冻结的', Object.isFrozen(d0.offsetsByViewType), true);
  assert('默认 divider 是 null', d0.divider, null);

  assert('new RecyclerViewItemDecoration(null) 等价于空 options',
         JSON.stringify(new RecyclerViewItemDecoration(null).offsets), '{"left":0,"top":0,"right":0,"bottom":0}');
  bad = 5;
  assert('options 不是对象抛 TypeError', thrown(() => new RecyclerViewItemDecoration(bad)), 'TypeError');

  // offsets validation
  const d1 = new RecyclerViewItemDecoration({ offsets: { top: 8, bottom: 16, left: -4 } });
  assert('构造传入部分 offsets，缺省边补 0（支持负数）',
         JSON.stringify(d1.offsets), '{"left":-4,"top":8,"right":0,"bottom":16}');
  bad = 'x';
  assert('offsets 不是对象抛 TypeError', thrown(() => new RecyclerViewItemDecoration({ offsets: bad })), 'TypeError');
  assert('offsets 含 NaN 抛 TypeError', thrown(() => new RecyclerViewItemDecoration({ offsets: { top: NaN } })), 'TypeError');
  assert('offsets 含 Infinity 抛 TypeError', thrown(() => new RecyclerViewItemDecoration({ offsets: { right: Infinity } })), 'TypeError');
  bad = 'abc';
  assert("offsets 含 'abc' 抛 TypeError", thrown(() => new RecyclerViewItemDecoration({ offsets: { bottom: bad } })), 'TypeError');

  d1.offsets = { left: 8, right: 8 };
  assert('offsets 属性写读', JSON.stringify(d1.offsets), '{"left":8,"top":0,"right":8,"bottom":0}');
  d1.offsets = null;
  assert('offsets 写 null 重置为全 0', JSON.stringify(d1.offsets), '{"left":0,"top":0,"right":0,"bottom":0}');

  // offsetsByViewType validation
  const d2 = new RecyclerViewItemDecoration({
    offsetsByViewType: { header: { top: 16, bottom: 8 }, item: { left: 8 } },
  });
  assert('offsetsByViewType 读回 header', JSON.stringify(d2.offsetsByViewType.header), '{"left":0,"top":16,"right":0,"bottom":8}');
  assert('offsetsByViewType 读回的条目也是冻结的', Object.isFrozen(d2.offsetsByViewType.header), true);
  bad = 'x';
  assert('offsetsByViewType 不是对象抛 TypeError',
         thrown(() => new RecyclerViewItemDecoration({ offsetsByViewType: bad })), 'TypeError');
  assert('offsetsByViewType 条目值不是对象抛 TypeError',
         thrown(() => new RecyclerViewItemDecoration({ offsetsByViewType: { a: bad } })), 'TypeError');
  assert('offsetsByViewType 条目含 NaN 抛 TypeError',
         thrown(() => new RecyclerViewItemDecoration({ offsetsByViewType: { a: { left: NaN } } })), 'TypeError');
  d2.offsetsByViewType = null;
  assert('offsetsByViewType 写 null 重置为空对象', JSON.stringify(d2.offsetsByViewType), '{}');

  // divider validation
  const d3 = new RecyclerViewItemDecoration({ divider: { color: '#ff0000' } });
  assert('divider 默认字段',
         JSON.stringify(d3.divider),
         '{"color":"#ff0000","thickness":1,"orientation":"vertical","insetStart":0,"insetEnd":0,' +
         '"showBeforeFirst":false,"showAfterLast":false,"drawOver":false,"viewTypes":null}');
  assert('divider 读出来是冻结的', Object.isFrozen(d3.divider), true);
  bad = {};
  assert('divider 缺少 color 抛 TypeError', thrown(() => new RecyclerViewItemDecoration({ divider: bad })), 'TypeError');
  assert('构造时 divider color 非法抛 TypeError',
         thrown(() => new RecyclerViewItemDecoration({ divider: { color: '#GGG' } })), 'TypeError');
  bad = 'diagonal';
  assert('构造时 divider orientation 非法抛 TypeError',
         thrown(() => new RecyclerViewItemDecoration({ divider: { color: '#000', orientation: bad } })), 'TypeError');
  assert('divider thickness 为负数抛 RangeError',
         thrown(() => new RecyclerViewItemDecoration({ divider: { color: '#000', thickness: -1 } })), 'RangeError');
  assert('divider insetStart 为负数抛 RangeError',
         thrown(() => new RecyclerViewItemDecoration({ divider: { color: '#000', insetStart: -1 } })), 'RangeError');
  assert('divider insetEnd 为负数抛 RangeError',
         thrown(() => new RecyclerViewItemDecoration({ divider: { color: '#000', insetEnd: -1 } })), 'RangeError');
  assert('divider thickness 为 NaN 抛 TypeError',
         thrown(() => new RecyclerViewItemDecoration({ divider: { color: '#000', thickness: NaN } })), 'TypeError');

  const divWarnColor = warnings(() => { d3.divider = { color: '#GGG' }; });
  assert('属性写错 divider.color 打警告且原值不变',
         divWarnColor.includes('#GGG') && d3.divider !== null && d3.divider.color === '#ff0000', true);
  bad = 'diagonal';
  const divWarnOrient = warnings(() => { d3.divider = { color: '#00ff00', orientation: bad }; });
  assert('属性写错 divider.orientation 打警告且原值不变',
         divWarnOrient.includes('diagonal') && d3.divider !== null && d3.divider.color === '#ff0000', true);

  d3.divider = {
    color: 'rgba(0, 0, 255, 0.5)',
    thickness: 2,
    orientation: 'both',
    insetStart: 8,
    insetEnd: 12,
    showBeforeFirst: true,
    showAfterLast: true,
    drawOver: true,
    viewTypes: ['header', /** @type {any} */ (5)],
  };
  assert('divider 完整属性写读',
         d3.divider !== null && d3.divider.color === 'rgba(0, 0, 255, 0.5)' &&
         d3.divider.thickness === 2 && d3.divider.orientation === 'both' &&
         d3.divider.insetStart === 8 && d3.divider.insetEnd === 12 &&
         d3.divider.showBeforeFirst === true && d3.divider.showAfterLast === true &&
         d3.divider.drawOver === true && d3.divider.viewTypes !== null &&
         d3.divider.viewTypes.join(',') === 'header,5', true);
  assert('divider.viewTypes 是冻结的', d3.divider !== null && Object.isFrozen(d3.divider.viewTypes), true);
  d3.divider = null;
  assert('divider 写 null 清除', d3.divider, null);

  // ===== RecyclerView decoration management (free) =====
  console.log('  --- 列表装饰：RecyclerView 管理 ---');
  const list = new RecyclerView();
  assert('itemDecorations 默认空数组且冻结',
         Array.isArray(list.itemDecorations) && list.itemDecorations.length === 0 && Object.isFrozen(list.itemDecorations), true);
  assert('itemDecorations 没变时每次读是同一个数组', list.itemDecorations === list.itemDecorations, true);
  bad = list;
  assert('addItemDecoration 少参数抛 TypeError', thrown(() => bad.addItemDecoration()), 'TypeError');
  bad = {};
  assert('addItemDecoration 传普通对象抛 TypeError', thrown(() => list.addItemDecoration(bad)), 'TypeError');
  list.addItemDecoration(d1);
  assert('addItemDecoration 追加', list.itemDecorations.length === 1 && list.itemDecorations[0] === d1, true);
  assert('同一装饰重复加到同一列表抛 InvalidStateError', thrown(() => list.addItemDecoration(d1)), 'InvalidStateError');
  list.addItemDecoration(d2, 0);
  assert('addItemDecoration 指定 index 插入', list.itemDecorations[0] === d2 && list.itemDecorations[1] === d1, true);
  assert('addItemDecoration 负 index 抛 RangeError', thrown(() => list.addItemDecoration(d3, -1)), 'RangeError');
  assert('addItemDecoration 越界 index 抛 RangeError', thrown(() => list.addItemDecoration(d3, 9)), 'RangeError');
  assert('removeItemDecoration 未添加的抛 NotFoundError', thrown(() => list.removeItemDecoration(d3)), 'NotFoundError');
  bad = {};
  assert('removeItemDecoration 传普通对象抛 TypeError', thrown(() => list.removeItemDecoration(bad)), 'TypeError');
  list.removeItemDecoration(d2);
  assert('removeItemDecoration 删掉后剩下 d1', list.itemDecorations.length === 1 && list.itemDecorations[0] === d1, true);
  const other = new RecyclerView();
  other.addItemDecoration(d1);
  assert('同一个装饰可以给多个列表共享', other.itemDecorations[0] === d1, true);
  assert('invalidateItemDecorations 自由时抛 InvalidStateError', thrown(() => list.invalidateItemDecorations()), 'InvalidStateError');

  // ===== Attached: offsets, offsetsByViewType, dividers, live updates =====
  console.log('  --- 列表装饰：挂上 ---');
  const rv = new RecyclerView();
  rv.paddingTop = TOP;
  const lm = new LinearLayoutManager();
  rv.layoutManager = lm;
  rv.itemAnimator = null;
  rv.items = [
    { id: 'h0', viewType: 'header' },
    { id: 'i1', viewType: 'default' },
    { id: 'i2', viewType: 'default' },
    { id: 'i3', viewType: 'default' },
  ];
  rv.addEventListener('createview', (e) => {
    const cell = new TextView();
    cell.background = new ColorDrawable('#eeeeee');
    cell.layout = { width: 'matchParent', height: ROW };
    e.view = cell;
  });
  rv.addEventListener('bindview', (e) => {
    if (e.view instanceof TextView) e.view.text = String(e.id);
  });

  const decor = new RecyclerViewItemDecoration({
    offsets: { left: 8, top: 4, right: 8, bottom: 12 },
    offsetsByViewType: { header: { left: 16, top: 24, right: 16, bottom: 24 } },
  });
  rv.addItemDecoration(decor);
  activity.contentView = rv;
  assert('带装饰的列表排好', await until(() => rv.viewAt(3) !== null, 3000), true);
  await sleep(100);

  const listWidth = rv.frame === null ? 0 : rv.frame.width;
  const f = (/** @type {number} */ p) => /** @type {View} */ (rv.viewAt(p)).frame;
  const f0 = f(0);
  const f1 = f(1);
  const f2 = f(2);
  assert('header 使用 offsetsByViewType：left=16, top=TOP+24',
         f0 !== null && near(f0.x, 16, 0.5) && near(f0.width, listWidth - 32, 1) && near(f0.y, TOP + 24, 0.5), true);
  assert('default 使用默认 offsets：接在 header bottom(24) + 自己 top(4) 后面',
         f1 !== null && near(f1.x, 8, 0.5) && near(f1.width, listWidth - 16, 1) &&
         near(f1.y, TOP + 24 + ROW + 24 + 4, 0.5), true);
  assert('两个 default 之间相距 12 + 4',
         f2 !== null && f1 !== null && near(f2.y, f1.y + ROW + 16, 0.5), true);

  // Live update while attached
  decor.offsetsByViewType = null;
  decor.offsets = null;
  assert('挂着时清掉 offsets：自动重排贴齐',
         await until(() => {
           const f0 = rv.viewAt(0)?.frame;
           const f1 = rv.viewAt(1)?.frame;
           return f0 != null && f1 != null && near(f0.x, 0, 0.5) && near(f0.y, TOP, 0.5) && near(f1.y, TOP + ROW, 0.5);
         }, 3000), true);

  // Divider spacing (drawOver: false)
  decor.divider = { color: '#ff0000', thickness: 8, showBeforeFirst: true, showAfterLast: true };
  assert('竖向分割线 drawOver=false 且 showBeforeFirst=true：第 0 项向下让出 8dp，第 1 项再让出 8dp',
         await until(() => {
           const f0 = rv.viewAt(0)?.frame;
           const f1 = rv.viewAt(1)?.frame;
           return f0 != null && f1 != null && near(f0.y, TOP + 8, 0.5) && near(f1.y, TOP + 8 + ROW + 8, 0.5);
         }, 3000), true);

  decor.divider = { color: '#ff0000', thickness: 8, showBeforeFirst: false, showAfterLast: false };
  assert('showBeforeFirst=false：第 0 项顶着 TOP，第 1 项间隔 8dp',
         await until(() => {
           const f0 = rv.viewAt(0)?.frame;
           const f1 = rv.viewAt(1)?.frame;
           return f0 != null && f1 != null && near(f0.y, TOP, 0.5) && near(f1.y, TOP + ROW + 8, 0.5);
         }, 3000), true);

  // drawOver: true does not reserve offset space
  decor.divider = { color: '#ff0000', thickness: 8, drawOver: true };
  assert('drawOver=true 时不额外占用排版空间',
         await until(() => {
           const f0 = rv.viewAt(0)?.frame;
           const f1 = rv.viewAt(1)?.frame;
           return f0 != null && f1 != null && near(f0.y, TOP, 0.5) && near(f1.y, TOP + ROW, 0.5);
         }, 3000), true);

  // viewTypes filtering on divider
  decor.divider = { color: '#00ff00', thickness: 8, viewTypes: ['header'] };
  assert('divider.viewTypes 只给 header 加分割线间距',
         await until(() => {
           const f0 = rv.viewAt(0)?.frame;
           const f1 = rv.viewAt(1)?.frame;
           const f2 = rv.viewAt(2)?.frame;
           return f0 != null && f1 != null && f2 != null &&
                  near(f0.y, TOP, 0.5) && near(f1.y, TOP + ROW + 8, 0.5) && near(f2.y, TOP + 2 * ROW + 8, 0.5);
         }, 3000), true);

  // Multiple decorations stack
  const extra = new RecyclerViewItemDecoration({ offsets: { bottom: 4 } });
  rv.addItemDecoration(extra);
  assert('多个装饰累加偏移量',
         await until(() => {
           const f1 = rv.viewAt(1)?.frame;
           const f2 = rv.viewAt(2)?.frame;
           return f1 != null && f2 != null && near(f1.y, TOP + ROW + 12, 0.5) && near(f2.y, TOP + 2 * ROW + 16, 0.5);
         }, 3000), true);
  assert('挂着时 invalidateItemDecorations 不抛', thrown(() => rv.invalidateItemDecorations()), '没抛');
  rv.removeItemDecoration(extra);

  // Grid with both-axes divider
  decor.divider = { color: '#0000ff', thickness: 8, orientation: 'both' };
  rv.layoutManager = new GridLayoutManager({ spanCount: 2 });
  assert('网格双向分割线：第 1 列向右偏移、第 1 行向下偏移',
         await until(() => {
           const f0 = rv.viewAt(0)?.frame;
           const f1 = rv.viewAt(1)?.frame;
           const f2 = rv.viewAt(2)?.frame;
           return f0 != null && f1 != null && f2 != null &&
                  near(f0.x, 0, 0.5) && f1.x > listWidth / 2 - 4 && near(f2.y, TOP + ROW + 8, 0.5);
         }, 3000), true);

  // Detach & reattach preserves decorations
  rv.layoutManager = lm;
  decor.divider = null;
  decor.offsets = { top: 8, bottom: 8 };
  await until(() => {
    const f0 = rv.viewAt(0)?.frame;
    return f0 != null && near(f0.y, TOP + 8, 0.5);
  }, 3000);
  activity.contentView = null;
  activity.contentView = rv;
  assert('拿下来再放回去：装饰仍在',
         await until(() => {
           const f0 = rv.viewAt(0)?.frame;
           const f1 = rv.viewAt(1)?.frame;
           return f0 != null && f1 != null && near(f0.y, TOP + 8, 0.5) && near(f1.y, TOP + 8 + ROW + 16, 0.5);
         }, 3000), true);

  // Density change keeps decoration offsets in dp
  const changed = new Promise((resolve) => {
    activity.addEventListener('windowinsetschange', () => resolve(true), { once: true });
    setTimeout(() => resolve(false), 10000);
  });
  console.log('[acceptance] density 560');
  assert('密度改成 560 dpi（等边衬变化）', await changed, true);
  await sleep(600);
  assert('密度变化后装饰间距保持 dp（TOP+8 和 +16）',
         await until(() => {
           const f0 = rv.viewAt(0)?.frame;
           const f1 = rv.viewAt(1)?.frame;
           return f0 != null && f1 != null && near(f0.y, TOP + 8, 1) && near(f1.y, TOP + 8 + ROW + 16, 1);
         }, 3000), true);

  const restored = new Promise((resolve) => {
    activity.addEventListener('windowinsetschange', () => resolve(true), { once: true });
    setTimeout(() => resolve(false), 10000);
  });
  console.log('[acceptance] density restore');
  assert('密度还原', await restored, true);
  await sleep(600);

  activity.contentView = null;
}
