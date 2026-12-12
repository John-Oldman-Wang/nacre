// The second step of lists: drag to reorder and swipe to delete (Java's ItemTouchHelper), all
// on RecyclerView.
//
// As decided for the list step:
// - State: dragDirections, swipeDirections (arrays of directions; empty means not allowed),
//   dragViewTypes, swipeViewTypes (which kinds of cells can; null means all kinds),
//   isLongPressDragEnabled, isItemViewSwipeEnabled, swipeThreshold, moveThreshold.
// - Actions: startDrag(cell), startSwipe(cell) (drag handles: call them in the handle's
//   touchstart).
// - Events, all on the list and dispatched synchronously: itemdragstart / itemdragmove /
//   itemdragend, itemmove (dragged past the neighboring item; cancelable: the positions are not
//   swapped), itemswipestart / itemswipemove / itemswipeend, itemdismiss (swiped away; cancelable:
//   springs back).
//   The two *move events come every frame and are cancelable: the default translation is not
//   applied.
// - The runtime changes items directly for drags and swipes: unless canceled, itemmove moves the
//   item and itemdismiss removes it. If a listener writes items itself, what JS wrote wins.
//
// The gestures are performed by run-device.sh with adb: drag (hold for 1 second, then move in 8
// steps) is a long-press drag, swipe is a swipe.
// This phone (Pixel 6) is 420 dpi, 1 dp = 2.625 pixels; a cell is 64 dp tall, which is 168 pixels.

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

const ROW = 64;
const TOP = 128;
const ROW_PX = 168;

/** @param {import("../main.js").StepContext} ctx */
export async function stepListTouch(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  /** @type {any} */
  const g = globalThis;
  /** @type {any} */
  let bad;

  // ===== Classes and state while free =====
  console.log('  --- 列表 2b：类 ---');
  for (const name of ['RecyclerViewItemEvent', 'RecyclerViewItemOffsetEvent', 'RecyclerViewItemMoveEvent',
                      'RecyclerViewItemDismissEvent']) {
    assert(name + ' 在全局', typeof g[name], 'function');
  }
  assert('不接 ItemTouchHelper 这个类（放在列表上）', typeof g.ItemTouchHelper, 'undefined');
  /** @type {any} */
  const free = new g.RecyclerView();
  for (const name of ['itemTouchHelper', 'attachToRecyclerView', 'setItemTouchHelper', 'getMovementFlags', 'onMove',
                      'onSwiped', 'onChildDraw', 'canDropOver']) {
    assert('RecyclerView 没有 ' + name, name in free, false);
  }

  console.log('  --- 列表 2b：状态（自由）---');
  assert('dragDirections 默认是空数组', Array.isArray(free.dragDirections) && free.dragDirections.length === 0, true);
  assert('dragDirections 读出来是冻结的', Object.isFrozen(free.dragDirections), true);
  assert('swipeDirections 默认是空数组', Array.isArray(free.swipeDirections) && free.swipeDirections.length === 0, true);
  assert('dragViewTypes 默认 null（所有种类）', free.dragViewTypes, null);
  assert('swipeViewTypes 默认 null（所有种类）', free.swipeViewTypes, null);
  assert('isLongPressDragEnabled 默认 true', free.isLongPressDragEnabled, true);
  assert('isItemViewSwipeEnabled 默认 true', free.isItemViewSwipeEnabled, true);
  assert('swipeThreshold 默认 0.5', free.swipeThreshold, 0.5);
  assert('moveThreshold 默认 0.5', free.moveThreshold, 0.5);

  free.dragDirections = ['up', 'down'];
  assert('dragDirections 写读', free.dragDirections.join(','), 'up,down');
  free.swipeDirections = ['start', 'end', 'left', 'right'];
  assert('swipeDirections 写读', free.swipeDirections.join(','), 'start,end,left,right');
  const dirWarn = warnings(() => { free.dragDirections = ['up', 'diagonal']; });
  assert('方向里有一个写错：打警告，列出全部可选值',
         dirWarn.includes('"diagonal"') && dirWarn.includes('up / down / left / right / start / end'), true);
  assert('方向里有一个写错：整次不生效', free.dragDirections.join(','), 'up,down');
  assert("dragDirections 写 'up'（不是数组）抛 TypeError", thrown(() => { free.dragDirections = 'up'; }), 'TypeError');
  assert('dragDirections 写 null 抛 TypeError', thrown(() => { free.dragDirections = null; }), 'TypeError');

  free.dragViewTypes = ['default', 5];
  assert('dragViewTypes 写读：照 String() 转', free.dragViewTypes.join(','), 'default,5');
  assert('dragViewTypes 读出来是冻结的', Object.isFrozen(free.dragViewTypes), true);
  free.dragViewTypes = null;
  assert('dragViewTypes 写 null：所有种类', free.dragViewTypes, null);
  assert("dragViewTypes 写 'x'（不是数组）抛 TypeError", thrown(() => { free.dragViewTypes = 'x'; }), 'TypeError');
  free.swipeViewTypes = ['a'];
  assert('swipeViewTypes 写读', free.swipeViewTypes.join(','), 'a');

  bad = 0;
  free.isLongPressDragEnabled = bad;
  assert('isLongPressDragEnabled 照 Boolean() 转', free.isLongPressDragEnabled, false);
  free.isItemViewSwipeEnabled = false;
  assert('isItemViewSwipeEnabled 写读', free.isItemViewSwipeEnabled, false);
  free.swipeThreshold = 0.3;
  assert('swipeThreshold 写读', free.swipeThreshold, 0.3);
  assert('swipeThreshold 大于 1 抛 RangeError', thrown(() => { free.swipeThreshold = 1.5; }), 'RangeError');
  assert('moveThreshold 小于 0 抛 RangeError', thrown(() => { free.moveThreshold = -0.1; }), 'RangeError');
  bad = 'x';
  assert("swipeThreshold 写 'x' 抛 TypeError", thrown(() => { free.swipeThreshold = bad; }), 'TypeError');
  assert('写错之后 swipeThreshold 不变', free.swipeThreshold, 0.3);

  assert('startDrag 少参数抛 TypeError', thrown(() => free.startDrag()), 'TypeError');
  assert("startDrag('x') 抛 TypeError", thrown(() => free.startDrag('x')), 'TypeError');
  assert('startDrag 自由时抛 InvalidStateError', thrown(() => free.startDrag(new TextView())), 'InvalidStateError');
  assert('startSwipe 自由时抛 InvalidStateError', thrown(() => free.startSwipe(new TextView())), 'InvalidStateError');

  // Event classes: can be constructed, fields are read-only
  const tv = new TextView();
  const ie = new g.RecyclerViewItemEvent('itemdragstart', { view: tv, id: 'a' });
  assert('RecyclerViewItemEvent 的字段', [ie.view === tv, ie.id].join(','), 'true,a');
  const oe = new g.RecyclerViewItemOffsetEvent('itemdragmove', { view: tv, id: 1, dx: 2, dy: -3.5, isActive: 1 });
  assert('RecyclerViewItemOffsetEvent 的字段', [oe.id, oe.dx, oe.dy, oe.isActive].join(','), '1,2,-3.5,true');
  const me = new g.RecyclerViewItemMoveEvent('itemmove', { view: tv, id: 'a', from: 1, to: 3 });
  assert('RecyclerViewItemMoveEvent 的字段', [me.id, me.from, me.to].join(','), 'a,1,3');
  const de = new g.RecyclerViewItemDismissEvent('itemdismiss', { view: tv, id: 'a', direction: 'left' });
  assert('RecyclerViewItemDismissEvent 的字段', [de.id, de.direction].join(','), 'a,left');
  assert('RecyclerViewItemDismissEvent 不给 init 抛 TypeError',
         thrown(() => new /** @type {any} */ (g.RecyclerViewItemDismissEvent)('itemdismiss')), 'TypeError');
  assert('RecyclerViewItemDismissEvent 缺少 direction 抛 TypeError',
         thrown(() => new /** @type {any} */ (g.RecyclerViewItemDismissEvent)('itemdismiss', {})), 'TypeError');
  assert('RecyclerViewItemDismissEvent 的 direction 写错抛 TypeError',
         thrown(() => new g.RecyclerViewItemDismissEvent('itemdismiss', { direction: /** @type {any} */ ('diagonal') })), 'TypeError');

  // ===== Attach =====
  console.log('  --- 列表 2b：挂上 ---');
  /** @type {any} */
  const rv = new g.RecyclerView();
  rv.paddingTop = TOP;
  const lm = new g.LinearLayoutManager();
  rv.layoutManager = lm;
  const ids = Array.from({ length: 30 }, (_, i) => 'i' + i);
  rv.items = ids;
  /** @type {any[]} */
  const created = [];
  /** @type {any} */
  let handleTarget = null;
  let touchFinished = 0;
  rv.addEventListener('createview', (/** @type {any} */ e) => {
    const cell = new TextView();
    cell.layout = { width: 'matchParent', height: ROW };
    // Drag handle: when the finger goes down and handleTarget is this cell, start dragging or
    // swiping from here
    cell.addEventListener('touchstart', () => {
      if (handleTarget === 'drag') rv.startDrag(cell);
      if (handleTarget === 'swipe') rv.startSwipe(cell);
    });
    cell.addEventListener('touchend', () => { touchFinished++; });
    cell.addEventListener('touchcancel', () => { touchFinished++; });
    e.view = cell;
    created.push(cell);
  });
  rv.addEventListener('bindview', (/** @type {any} */ e) => { e.view.text = 'item ' + String(e.id); });

  /** @type {string[]} */
  let log = [];
  /** @type {any[]} */
  let offsets = [];
  /** @type {any[]} */
  let moves = [];
  /** @type {any[]} */
  let dismisses = [];
  /** @type {((e: any) => void) | null} */
  let onMoveHook = null;
  /** @type {((e: any) => void) | null} */
  let onDismissHook = null;
  /** @type {((e: any) => void) | null} */
  let onOffsetHook = null;
  for (const type of ['itemdragstart', 'itemdragend', 'itemswipestart', 'itemswipeend']) {
    rv.addEventListener(type, (/** @type {any} */ e) => {
      log.push(type + ':' + String(e.id));
      if (!(e instanceof g.RecyclerViewItemEvent)) log.push('不是 RecyclerViewItemEvent');
    });
  }
  for (const type of ['itemdragmove', 'itemswipemove']) {
    rv.addEventListener(type, (/** @type {any} */ e) => {
      if (log[log.length - 1] !== type) log.push(type);
      offsets.push({ type, id: e.id, dx: e.dx, dy: e.dy, isActive: e.isActive, cancelable: e.cancelable,
                     isClass: e instanceof g.RecyclerViewItemOffsetEvent, translationX: e.view.translationX });
      if (onOffsetHook !== null) onOffsetHook(e);
    });
  }
  rv.addEventListener('itemmove', (/** @type {any} */ e) => {
    log.push('itemmove:' + String(e.id));
    moves.push({ id: e.id, from: e.from, to: e.to, cancelable: e.cancelable, isClass: e instanceof g.RecyclerViewItemMoveEvent,
                 itemsAtDispatch: rv.items.map((/** @type {any} */ x) => x).join(',') });
    if (onMoveHook !== null) onMoveHook(e);
  });
  rv.addEventListener('itemdismiss', (/** @type {any} */ e) => {
    log.push('itemdismiss:' + String(e.id));
    dismisses.push({ id: e.id, direction: e.direction, cancelable: e.cancelable, isClass: e instanceof g.RecyclerViewItemDismissEvent,
                     stillThere: rv.items.includes(e.id) });
    if (onDismissHook !== null) onDismissHook(e);
  });
  const reset = () => { log = []; offsets = []; moves = []; dismisses = []; };
  // Scroll back to the top before each gesture: dragging to the screen edge scrolls the list along,
  // and cells needed later may no longer be on screen
  const toTop = async () => {
    rv.scrollToPosition(0, { offset: 0 });
    await until(() => lm.firstVisibleItemPosition === 0 && lm.firstCompletelyVisibleItemPosition === 0, 2000);
    await sleep(300);
  };

  activity.contentView = rv;
  assert('列表排好', await until(() => rv.viewAt(5) !== null, 3000), true);
  await sleep(300);

  assert('startDrag 不是这个列表的格子抛 NotFoundError', thrown(() => rv.startDrag(new TextView())), 'NotFoundError');
  assert('startDrag 这一项不能拖（方向是空的）抛 InvalidStateError', thrown(() => rv.startDrag(rv.viewAt(1))), 'InvalidStateError');
  assert('startSwipe 这一项不能划抛 InvalidStateError', thrown(() => rv.startSwipe(rv.viewAt(1))), 'InvalidStateError');

  // ===== Long-press drag =====
  console.log('  --- 列表 2b：长按拖动 ---');
  rv.dragDirections = ['up', 'down'];
  const dragged = rv.viewAt(1);
  reset();
  console.log('[acceptance] drag 0 ' + (2 * ROW_PX + ROW_PX / 2) + ' item i1');
  assert('长按拖动：来了 itemdragstart 和 itemdragend', await until(() => log.includes('itemdragend:i1'), 20000), true);
  await sleep(500);
  assert('顺序：itemdragstart 最先、itemdragend 最后', log[0] === 'itemdragstart:i1' && log[log.length - 1] === 'itemdragend:i1', true);
  assert('拖的时候每帧来 itemdragmove', offsets.filter((o) => o.type === 'itemdragmove').length > 3, true);
  const firstOffset = offsets.find((o) => o.type === 'itemdragmove');
  assert('itemdragmove 是 RecyclerViewItemOffsetEvent、能取消、带 id',
         firstOffset !== undefined && firstOffset.isClass && firstOffset.cancelable && firstOffset.id === 'i1', true);
  assert('手指按着时 isActive 是 true，松手后落位的动画里是 false',
         offsets.some((o) => o.isActive === true) && offsets.some((o) => o.isActive === false), true);
  // dy is how far the cell is from its current position: each time the positions swap, the cell
  // moves to its new position and dy falls back, never more than a little over one cell
  assert('拖着往下：dy 是正的（dp）', offsets.some((o) => o.dy > 0), true);
  assert('拖过了旁边的项：来了 itemmove', moves.length >= 2, true);
  const m0 = moves[0];
  assert('itemmove 是 RecyclerViewItemMoveEvent、能取消', m0 !== undefined && m0.isClass && m0.cancelable, true);
  assert('第一次 itemmove：i1 从 1 到 2', m0 === undefined ? '' : m0.id + ' ' + m0.from + '→' + m0.to, 'i1 1→2');
  assert('派发 itemmove 时 items 还是挪之前的', m0 !== undefined && m0.itemsAtDispatch.startsWith('i0,i1,i2'), true);
  const at = rv.items.indexOf('i1');
  assert('运行时把 items 里的 i1 挪过去了', at === moves[moves.length - 1].to && at >= 2, true);
  assert('别的项顺序不变、一个不少', rv.items.filter((/** @type {string} */ x) => x !== 'i1').join(',') ===
         ids.filter((x) => x !== 'i1').join(','), true);
  assert('拖的格子还是原来那个、在新位置上', rv.positionOf(dragged), at);
  assert('松手之后格子的平移还原', dragged.translationX === 0 && dragged.translationY === 0, true);

  // itemmove canceled: the positions are not swapped
  await toTop();
  const before = rv.items;
  onMoveHook = (e) => { if (e.id === 'i5') e.preventDefault(); };
  reset();
  console.log('[acceptance] drag 0 ' + (2 * ROW_PX + ROW_PX / 2) + ' item i5');
  assert('拖 i5：来了 itemdragend', await until(() => log.includes('itemdragend:i5'), 20000), true);
  await sleep(500);
  assert('itemmove 调了 preventDefault：来了 itemmove 但不换位置', moves.length > 0 && rv.items === before, true);
  onMoveHook = null;

  await toTop();
  // A listener writes items itself: what JS wrote wins. The finger keeps dragging, and each
  // itemmove is taken over by the listener (which puts i8 first)
  onMoveHook = (e) => {
    if (e.id !== 'i8') return;
    rv.items = ['i8', ...rv.items.filter((/** @type {string} */ x) => x !== 'i8')];
  };
  reset();
  console.log('[acceptance] drag 0 ' + (ROW_PX + ROW_PX / 2) + ' item i8');
  assert('拖 i8：来了 itemdragend', await until(() => log.includes('itemdragend:i8'), 20000), true);
  await sleep(600);
  assert('监听器里写了 items：以 JS 写的为准（i8 在最前面）', rv.items[0], 'i8');
  assert('运行时没有再挪一次（i8 只出现一次）', rv.items.filter((/** @type {string} */ x) => x === 'i8').length, 1);
  onMoveHook = null;

  // dragViewTypes does not include this kind of cell: a long press does not drag
  await toTop();
  rv.dragViewTypes = ['other'];
  reset();
  let beforeTouch = touchFinished;
  console.log('[acceptance] drag 0 ' + ROW_PX + ' item i10');
  await until(() => touchFinished > beforeTouch, 8000);
  await sleep(1200);
  assert('dragViewTypes 里没有这种格子：长按不拖', log.length, 0);
  rv.dragViewTypes = null;

  // Turn off long press and use a drag handle (startDrag in touchstart)
  await toTop();
  rv.isLongPressDragEnabled = false;
  reset();
  beforeTouch = touchFinished;
  console.log('[acceptance] drag 0 ' + ROW_PX + ' item i11');
  await until(() => touchFinished > beforeTouch, 8000);
  await sleep(1200);
  assert('isLongPressDragEnabled 关掉：长按不拖', log.length, 0);
  handleTarget = 'drag';
  await toTop();
  reset();
  // i2 sits at index 2 (~756 px), safely in the middle of the screen away from the gesture bar
  console.log('[acceptance] swipe 0 ' + (ROW_PX + ROW_PX / 2) + ' item i2');
  assert('touchstart 里 startDrag：手指一动就拖', await until(() => log.includes('itemdragend:i2'), 20000), true);
  assert('startDrag 拖过了旁边的项', moves.some((m) => m.id === 'i2'), true);
  handleTarget = null;
  rv.isLongPressDragEnabled = true;
  rv.dragDirections = [];

  // ===== Swipe to delete =====
  console.log('  --- 列表 2b：滑动删除 ---');
  rv.items = ids;
  await sleep(600);
  await toTop();
  rv.swipeDirections = ['left'];
  const swiped = rv.viewAt(3);
  reset();
  console.log('[acceptance] swipe -800 0 item i3');
  assert('划走：来了 itemdismiss 和 itemswipeend', await until(() => log.includes('itemswipeend:i3'), 20000), true);
  assert('顺序：itemswipestart、itemswipemove、itemdismiss、itemswipeend',
         log.join(',').replace(/(,itemswipemove)+/g, ',itemswipemove'), 'itemswipestart:i3,itemswipemove,itemdismiss:i3,itemswipeend:i3');
  const d0 = dismisses[0];
  assert('itemdismiss 是 RecyclerViewItemDismissEvent、能取消、带方向',
         d0 !== undefined && d0.isClass && d0.cancelable && d0.direction === 'left', true);
  assert('派发 itemdismiss 时 items 里还有它', d0 !== undefined && d0.stillThere, true);
  assert('运行时把 i3 从 items 里删掉了', rv.items.includes('i3'), false);
  assert('划着往左：dx 是负的', offsets.some((o) => o.type === 'itemswipemove' && o.dx < -100), true);
  assert('默认的平移：格子跟着手指挪', offsets.some((o) => o.type === 'itemswipemove' && o.translationX < -100), true);
  assert('删掉之后下面的项跟上来', await until(() => rv.viewAt(3) !== null && rv.viewAt(3).text === 'item i4', 3000), true);
  assert('划走的格子平移还原了', swiped.translationX, 0);

  // itemdismiss canceled: springs back
  onDismissHook = (e) => { if (e.id === 'i4') e.preventDefault(); };
  reset();
  console.log('[acceptance] swipe -800 0 item i4');
  assert('取消的那一次：来了 itemswipeend', await until(() => log.includes('itemswipeend:i4'), 20000), true);
  assert('itemdismiss 调了 preventDefault：i4 还在 items 里', rv.items.includes('i4'), true);
  assert('弹回来：格子回到原位', await until(() => rv.viewAt(3) !== null && rv.viewAt(3).text === 'item i4' &&
                                              rv.viewAt(3).translationX === 0, 3000), true);
  onDismissHook = null;

  // itemswipemove canceled: the default translation is not applied (it can still be swiped away)
  onOffsetHook = (e) => { if (e.type === 'itemswipemove' && e.id === 'i5') e.preventDefault(); };
  reset();
  console.log('[acceptance] swipe -800 0 item i5');
  assert('不做默认平移的那一次：照样划走', await until(() => log.includes('itemswipeend:i5'), 20000), true);
  assert('itemswipemove 调了 preventDefault：格子不跟着挪', offsets.filter((o) => o.id === 'i5').every((o) => o.translationX === 0), true);
  assert('i5 删掉了', rv.items.includes('i5'), false);
  onOffsetHook = null;

  // A listener writes items itself: keeps the item (what JS wrote wins), and the runtime springs it
  // back
  onDismissHook = (e) => {
    if (e.id !== 'i6') return;
    rv.items = [...rv.items];  // a new array with the same content: JS has taken over
  };
  reset();
  console.log('[acceptance] swipe -800 0 item i6');
  assert('JS 自己写 items 的那一次：来了 itemswipeend', await until(() => log.includes('itemswipeend:i6'), 20000), true);
  assert('JS 写的 items 里还有 i6：留着、弹回来', rv.items.includes('i6') &&
         await until(() => rv.positionOf(rv.viewAt(rv.items.indexOf('i6'))) === rv.items.indexOf('i6') &&
                           rv.viewAt(rv.items.indexOf('i6')).translationX === 0, 3000), true);
  onDismissHook = null;

  // swipeViewTypes does not include this kind of cell: it cannot be swiped
  rv.swipeViewTypes = ['other'];
  reset();
  console.log('[acceptance] swipe -800 0 item i7');
  await sleep(3000);
  assert('swipeViewTypes 里没有这种格子：不划', log.length, 0);
  rv.swipeViewTypes = null;

  // Turn off swiping directly with the finger and use startSwipe in touchstart
  rv.isItemViewSwipeEnabled = false;
  reset();
  console.log('[acceptance] swipe -800 0 item i8');
  await sleep(3000);
  assert('isItemViewSwipeEnabled 关掉：手指直接划不动', log.length, 0);
  handleTarget = 'swipe';
  reset();
  console.log('[acceptance] swipe -800 0 item i9');
  assert('touchstart 里 startSwipe：划走', await until(() => log.includes('itemswipeend:i9'), 20000), true);
  assert('startSwipe 划走的那一项删掉了', rv.items.includes('i9'), false);
  handleTarget = null;
  rv.isItemViewSwipeEnabled = true;
  rv.swipeDirections = [];

  // Everything off: neither drag nor swipe does anything
  reset();
  console.log('[acceptance] swipe -800 0 item i10');
  await sleep(3000);
  assert('方向都是空的：划不动', log.length, 0);

  activity.contentView = null;
}
