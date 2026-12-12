// RecyclerView custom ItemAnimator (RecyclerViewItemAnimator): JS-driven add, remove, move and
// change item animations using view.animate() (Promise) or finish(), with AbortSignal cancellation
// and endAnimation / endAnimations support.
//
// Following the general rules for binding classes:
// - RecyclerViewItemAnimator shares the RecyclerView.itemAnimator slot alongside DefaultItemAnimator.
// - Durations are milliseconds (>= 0); positions and deltas are dp.
// - Returning a Promise finishes the item animation when settled; calling finish() finishes
//   explicitly (synchronous or asynchronous). Stale finishes after endAnimation/endAnimations are
//   safely ignored.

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

const ROW = 64;
const TOP = 128;

/** @param {import("../main.js").StepContext} ctx */
export async function stepListAnimator(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  /** @type {any} */
  let bad;

  // ===== Class & free state =====
  console.log('  --- 列表自定义动画：类与自由状态 ---');
  assert('RecyclerViewItemAnimator 在全局', typeof RecyclerViewItemAnimator, 'function');
  if (typeof RecyclerViewItemAnimator !== 'function') return;

  const anim = new RecyclerViewItemAnimator();
  assert('addDuration 默认 120', anim.addDuration, 120);
  assert('removeDuration 默认 120', anim.removeDuration, 120);
  assert('moveDuration 默认 250', anim.moveDuration, 250);
  assert('changeDuration 默认 250', anim.changeDuration, 250);
  assert('supportsChangeAnimations 默认 true', anim.supportsChangeAnimations, true);
  assert('add/remove/move/change 默认都是 null',
         anim.add === null && anim.remove === null && anim.move === null && anim.change === null, true);
  assert('自由时 isRunning 为 false', anim.isRunning, false);

  assert('new RecyclerViewItemAnimator(null) 等价于空 options',
         new RecyclerViewItemAnimator(null).addDuration, 120);
  bad = 5;
  assert('options 不是对象抛 TypeError', thrown(() => new RecyclerViewItemAnimator(bad)), 'TypeError');
  assert('addDuration 负数抛 RangeError', thrown(() => new RecyclerViewItemAnimator({ addDuration: -1 })), 'RangeError');
  assert('removeDuration NaN 抛 TypeError', thrown(() => new RecyclerViewItemAnimator({ removeDuration: NaN })), 'TypeError');
  bad = 'fn';
  assert('add 不是函数或 null 抛 TypeError', thrown(() => new RecyclerViewItemAnimator({ add: bad })), 'TypeError');

  anim.addDuration = 150;
  anim.removeDuration = 160;
  anim.moveDuration = 200;
  anim.changeDuration = 220;
  anim.supportsChangeAnimations = false;
  assert('时长与 supportsChangeAnimations 写读',
         [anim.addDuration, anim.removeDuration, anim.moveDuration, anim.changeDuration, anim.supportsChangeAnimations].join(','),
         '150,160,200,220,false');
  assert('moveDuration 写负数抛 RangeError', thrown(() => { anim.moveDuration = -5; }), 'RangeError');
  bad = 'nope';
  assert('remove 写非函数抛 TypeError', thrown(() => { anim.remove = bad; }), 'TypeError');
  bad = anim;
  assert('isRunning 只读，写抛 TypeError', thrown(() => { bad.isRunning = true; }), 'TypeError');
  assert('endAnimation 少参数抛 TypeError', thrown(() => bad.endAnimation()), 'TypeError');
  assert('endAnimation 传非 View 抛 TypeError', thrown(() => anim.endAnimation(bad)), 'TypeError');
  assert('自由视图调 endAnimation 不抛', thrown(() => anim.endAnimation(new TextView())), '没抛');
  assert('自由时调 endAnimations 不抛', thrown(() => anim.endAnimations()), '没抛');

  // Shared in RecyclerView.itemAnimator slot
  const listA = new RecyclerView();
  const listB = new RecyclerView();
  listA.itemAnimator = anim;
  listB.itemAnimator = anim;
  assert('同一个 RecyclerViewItemAnimator 可给多个列表共用',
         listA.itemAnimator === anim && listB.itemAnimator === anim, true);
  listA.itemAnimator = null;
  assert('itemAnimator 写 null 清除', listA.itemAnimator, null);

  // ===== Attached: add, move, remove, change =====
  console.log('  --- 列表自定义动画：挂上与回调 ---');
  /** @type {any[]} */
  const events = [];
  /** @type {AbortSignal[]} */
  const signals = [];

  const custom = new RecyclerViewItemAnimator({
    addDuration: 150,
    removeDuration: 150,
    moveDuration: 150,
    changeDuration: 150,
    supportsChangeAnimations: true,
    add(c) {
      events.push({ kind: 'add', id: c.id, viewType: c.viewType, duration: c.duration, isView: c.view instanceof View });
      signals.push(c.signal);
      c.view.alpha = 0;
      return c.view.animate({ alpha: 1 }, { duration: c.duration, signal: c.signal });
    },
    remove(c) {
      events.push({ kind: 'remove', id: c.id, viewType: c.viewType, duration: c.duration });
      signals.push(c.signal);
      return c.view.animate({ alpha: 0 }, { duration: c.duration, signal: c.signal });
    },
    move(c) {
      events.push({ kind: 'move', id: c.id, deltaX: c.deltaX, deltaY: c.deltaY, duration: c.duration });
      signals.push(c.signal);
      c.view.translationX = -c.deltaX;
      c.view.translationY = -c.deltaY;
      return c.view.animate({ translationX: 0, translationY: 0 }, { duration: c.duration, signal: c.signal });
    },
    change(c) {
      events.push({
        kind: 'change',
        id: c.id,
        oldViewType: c.oldViewType,
        newViewType: c.newViewType,
        hasOld: c.oldView instanceof View,
        hasNew: c.newView instanceof View,
      });
      signals.push(c.signal);
      if (c.newView !== null) c.newView.alpha = 0;
      const tasks = [];
      if (c.oldView !== null) tasks.push(c.oldView.animate({ alpha: 0 }, { duration: c.duration, signal: c.signal }));
      if (c.newView !== null) tasks.push(c.newView.animate({ alpha: 1 }, { duration: c.duration, signal: c.signal }));
      return Promise.all(tasks);
    },
  });

  const rv = new RecyclerView();
  rv.paddingTop = TOP;
  rv.layoutManager = new LinearLayoutManager();
  rv.itemAnimator = custom;
  rv.items = ['a', 'b', 'c'];
  rv.addEventListener('createview', (e) => {
    const cell = new TextView();
    cell.layout = { width: 'matchParent', height: e.viewType === 'alt' ? ROW * 2 : ROW };
    e.view = cell;
  });
  rv.addEventListener('bindview', (e) => {
    if (e.view instanceof TextView) e.view.text = String(e.id) + ':' + e.viewType;
  });

  activity.contentView = rv;
  assert('初始列表排好', await until(() => rv.viewAt(2) !== null, 3000), true);
  await sleep(100);
  events.length = 0;
  signals.length = 0;

  // Insert 'x' at position 0 -> triggers add('x') and move('a', 'b', 'c')
  rv.items = ['x', 'a', 'b', 'c'];
  assert('插入项时 isRunning 立即或很快为 true', await until(() => custom.isRunning === true, 1000), true);
  assert('插入触发 add 与 move 回调',
         await until(() => events.some((e) => e.kind === 'add' && e.id === 'x') &&
                           events.some((e) => e.kind === 'move' && e.deltaY > 0), 2000), true);
  assert('动画结束后 isRunning 回到 false', await until(() => custom.isRunning === false, 2000), true);
  assert('新增项动画结束后 alpha 为 1', rv.viewAt(0)?.alpha, 1);
  assert('移动项动画结束后 translationY 为 0', rv.viewAt(1)?.translationY, 0);

  // Remove 'x' -> triggers remove('x') and move('a', 'b', 'c')
  events.length = 0;
  rv.items = ['a', 'b', 'c'];
  assert('删除触发 remove 回调',
         await until(() => events.some((e) => e.kind === 'remove' && e.id === 'x'), 2000), true);
  assert('删除动画结束后 isRunning 回到 false', await until(() => custom.isRunning === false, 2000), true);

  // Change viewType of 'a' -> triggers change('a') when supportsChangeAnimations is true
  events.length = 0;
  rv.items = [{ id: 'a', viewType: 'alt' }, 'b', 'c'];
  assert('supportsChangeAnimations=true 时换 viewType 触发 change 回调',
         await until(() => events.some((e) => e.kind === 'change' && e.id === 'a' &&
                                           e.oldViewType === 'default' && e.newViewType === 'alt' &&
                                           e.hasOld && e.hasNew), 2000), true);
  assert('change 动画结束后 isRunning 回到 false', await until(() => custom.isRunning === false, 2000), true);

  // supportsChangeAnimations = false skips change callback
  events.length = 0;
  custom.supportsChangeAnimations = false;
  rv.items = ['a', 'b', 'c'];
  await sleep(300);
  assert('supportsChangeAnimations=false 时不触发 change 回调',
         events.some((e) => e.kind === 'change'), false);
  custom.supportsChangeAnimations = true;

  // ===== Manual finish(), synchronous finish(), endAnimation(), endAnimations() =====
  console.log('  --- 列表自定义动画：finish 与取消 ---');
  let manualDone = false;
  custom.add = (c) => {
    c.view.alpha = 0.2;
    setTimeout(() => {
      manualDone = true;
      c.view.alpha = 1;
      c.finish();
    }, 150);
  };
  custom.move = null;
  rv.items = ['m', 'a', 'b', 'c'];
  assert('非 Promise 回调在调用 finish() 前 isRunning 为 true',
         await until(() => custom.isRunning && !manualDone, 1000), true);
  assert('手动 finish() 后 isRunning 变为 false', await until(() => manualDone && !custom.isRunning, 2000), true);

  // Synchronous finish()
  custom.add = (c) => { c.view.alpha = 1; c.finish(); };
  rv.items = ['s', 'm', 'a', 'b', 'c'];
  await sleep(50);
  assert('同步调用 finish() 后 isRunning 为 false', custom.isRunning, false);

  // endAnimation(view) aborts AbortSignal & resets view
  /** @type {AbortSignal | null} */
  let longSignal = null;
  custom.addDuration = 2000;
  custom.add = (c) => {
    longSignal = c.signal;
    c.view.alpha = 0;
    return c.view.animate({ alpha: 1 }, { duration: c.duration, signal: c.signal });
  };
  rv.items = ['long1', 's', 'm', 'a', 'b', 'c'];
  assert('长动画开始并拿到 view', await until(() => custom.isRunning && rv.viewAt(0) !== null, 2000), true);
  const v0 = /** @type {View} */ (rv.viewAt(0));
  custom.endAnimation(v0);
  const sig = /** @type {AbortSignal | null} */ (longSignal);
  assert('endAnimation 立即触发 AbortSignal', sig !== null && sig.aborted, true);
  assert('endAnimation 后 isRunning 变为 false', custom.isRunning, false);
  assert('endAnimation 重置视图 alpha 为 1', v0.alpha, 1);
  await sleep(100);

  // endAnimations() cancels all running animations
  /** @type {AbortSignal[]} */
  const batchSignals = [];
  custom.add = (c) => {
    batchSignals.push(c.signal);
    c.view.alpha = 0;
    return c.view.animate({ alpha: 1 }, { duration: 2000, signal: c.signal });
  };
  rv.items = ['b1', 'b2', 'long1', 's', 'm', 'a', 'b', 'c'];
  assert('批量长动画运行中', await until(() => batchSignals.length >= 2 && custom.isRunning, 2000), true);
  custom.endAnimations();
  assert('endAnimations 中止全部 signal', batchSignals.every((s) => s.aborted), true);
  assert('endAnimations 后 isRunning 为 false', custom.isRunning, false);
  await sleep(100);

  // Throwing callback does not wedge isRunning
  custom.add = () => { throw new Error('boom'); };
  rv.items = ['err1', 'b1', 'b2', 'long1', 's', 'm', 'a', 'b', 'c'];
  await sleep(100);
  assert('回调同步抛错后 isRunning 仍为 false', custom.isRunning, false);

  activity.contentView = null;
}
