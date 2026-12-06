// Insets that follow the keyboard animation frame by frame: windowinsetsanimationprepare,
// windowinsetsanimationstart, windowinsetsanimationprogress and windowinsetsanimationend on the
// activity (onPrepare, onStart, onProgress, onEnd of Android's WindowInsetsAnimation.Callback), and
// softInputAdjust on the activity.
//
// Decisions:
// - They live on activity (in the same place as windowinsetschange), not on View
// - All four events are dispatched synchronously and are not cancelable: at this moment the system
//   is doing something JS needs to follow (the keyboard animation)
// - One animation is one WindowInsetsAnimation object: types and duration are fixed, lowerBound and
//   upperBound are set at start (at prepare the system has not given them yet, so they are null),
//   fraction, interpolatedFraction and alpha update every frame; it cannot be constructed, and no
//   interpolator is exposed
// - Dragging the keyboard with a finger (controlWindowInsetsAnimation) is not part of this step
// - windowinsetschange is dispatched synchronously, and there is a prepare event: when switching to
//   the emoji panel the system plays no animation and only dispatches insets, and a deferred
//   windowinsetschange left the input bar 2 frames late, visibly flickering in screen recordings.
//   When an animation starts, the system first dispatches the end-state insets (windowinsetschange
//   arrives with the end values before start); when JS receives prepare it knows the insets this time
//   are driven by the animation
//
// The keyboard is shown and hidden with the text field's focus() / blur() (verified in the text
// field step), not by tapping with adb.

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

/**
 * How much the keyboard takes (dp, bottom edge); -1 if the insets are unavailable
 * @param {Activity} activity
 */
const imeBottom = (activity) => {
  const insets = activity.windowInsets;
  return insets === null ? -1 : insets.ime.bottom;
};

/** The numbers of the animation object that change at this moment @param {any} a */
const snap = (a) => ({ fraction: a.fraction, interpolatedFraction: a.interpolatedFraction, alpha: a.alpha });

/** @param {number[]} list */
const nonDecreasing = (list) => list.every((v, i) => i === 0 || v >= list[i - 1]);
/** @param {number[]} list */
const nonIncreasing = (list) => list.every((v, i) => i === 0 || v <= list[i - 1]);

/** @param {import("../main.js").StepContext} ctx */
export async function stepInsetsAnimation(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  console.log('  --- 跟着键盘动画走的边衬 ---');
  const any = /** @type {any} */ (globalThis);

  // ===== Classes =====
  assert('有 WindowInsetsAnimation 这个类', typeof any.WindowInsetsAnimation, 'function');
  assert('有 WindowInsetsAnimationEvent 这个类', typeof any.WindowInsetsAnimationEvent, 'function');
  assert('有 WindowInsetsAnimationProgressEvent 这个类', typeof any.WindowInsetsAnimationProgressEvent, 'function');
  if (typeof any.WindowInsetsAnimation === 'function') {
    assert('new WindowInsetsAnimation() 抛 TypeError（系统给的，不能 new）',
           thrown(() => new any.WindowInsetsAnimation()), 'TypeError');
  }
  if (typeof any.WindowInsetsAnimationEvent === 'function') {
    const made = new any.WindowInsetsAnimationEvent('windowinsetsanimationstart');
    assert('new WindowInsetsAnimationEvent 不带 init：animation 是 null', made.animation, null);
    assert('WindowInsetsAnimationEvent 是 Event', made instanceof Event, true);
    assert('new WindowInsetsAnimationEvent 默认不可取消', made.cancelable, false);
    assert('WindowInsetsAnimationEvent 的 animation 只读', thrown(() => { made.animation = null; }), 'TypeError');
    assert('init.animation 不是 WindowInsetsAnimation：抛 TypeError',
           thrown(() => new any.WindowInsetsAnimationEvent('x', { animation: {} })), 'TypeError');
  }
  if (typeof any.WindowInsetsAnimationProgressEvent === 'function') {
    const made = new any.WindowInsetsAnimationProgressEvent('windowinsetsanimationprogress');
    assert('new WindowInsetsAnimationProgressEvent 不带 init：windowInsets 是 null', made.windowInsets, null);
    assert('不带 init：animations 是冻结的空数组',
           Array.isArray(made.animations) && made.animations.length === 0 && Object.isFrozen(made.animations), true);
    assert('WindowInsetsAnimationProgressEvent 是 Event', made instanceof Event, true);
    assert('WindowInsetsAnimationProgressEvent 的 windowInsets 只读',
           thrown(() => { made.windowInsets = null; }), 'TypeError');
    assert('init.windowInsets 不是 WindowInsets：抛 TypeError',
           thrown(() => new any.WindowInsetsAnimationProgressEvent('x', { windowInsets: {} })), 'TypeError');
    assert('init.animations 里的元素不是 WindowInsetsAnimation：抛 TypeError',
           thrown(() => new any.WindowInsetsAnimationProgressEvent('x', { animations: [{}] })), 'TypeError');
    const current = activity.windowInsets;
    if (current !== null) {
      const withInsets = new any.WindowInsetsAnimationProgressEvent('x', { windowInsets: current });
      assert('init 给的 windowInsets 原样拿到', withInsets.windowInsets === current, true);
    }
  }
  // The Java way is not bound: callbacks are only subscribed as events on the activity, with no
  // dispatch mode and no passing modified insets down the subtree
  assert('View 上没有 setWindowInsetsAnimationCallback', 'setWindowInsetsAnimationCallback' in new View(), false);
  assert('页面上没有 setWindowInsetsAnimationCallback', 'setWindowInsetsAnimationCallback' in activity, false);

  // ===== Attach to the screen =====
  const screen = new LinearLayout();
  screen.orientation = 'vertical';
  const insets = activity.windowInsets;
  screen.paddingTop = insets === null ? 60 : insets.systemBars.top + 16;
  screen.paddingBottom = insets === null ? 24 : insets.systemBars.bottom + 8;
  screen.paddingStart = 16;
  screen.paddingEnd = 16;
  const label = new TextView();
  label.text = '跟着键盘动画走的边衬';
  label.textSize = 18;
  const field = new EditText();
  field.hint = '上面的输入框';
  field.textSize = 20;
  field.layout.width = 'matchParent';
  field.layout.height = 56;
  field.background = new ColorDrawable('#eef0f6');
  // Stretch the middle so the text field below is pushed to the very bottom of the screen: measures
  // whether the system pushes the whole window up (pan); only logged, not asserted
  const spacer = new View();
  spacer.layout.height = 0;
  spacer.layout.weight = 1;
  const bottomField = new EditText();
  bottomField.hint = '最底下的输入框';
  bottomField.textSize = 20;
  bottomField.layout.width = 'matchParent';
  bottomField.layout.height = 56;
  bottomField.background = new ColorDrawable('#f6eef0');
  screen.addView(label);
  screen.addView(field);
  screen.addView(spacer);
  screen.addView(bottomField);

  /** @type {any[]} */
  const log = [];
  /** @param {any} e */
  const onPrepare = (e) => {
    const an = e.animation;
    log.push({ phase: 'prepare', animation: an, state: an ? snap(an) : null,
               bounds: an ? [an.lowerBound, an.upperBound] : null,
               cancelable: e.cancelable, target: e.target === activity,
               isClass: typeof any.WindowInsetsAnimationEvent === 'function' && e instanceof any.WindowInsetsAnimationEvent,
               rootIme: imeBottom(activity) });
  };
  /** @param {any} e */
  const onStart = (e) => {
    log.push({ phase: 'start', animation: e.animation, state: e.animation ? snap(e.animation) : null,
               cancelable: e.cancelable, target: e.target === activity,
               isClass: typeof any.WindowInsetsAnimationEvent === 'function' && e instanceof any.WindowInsetsAnimationEvent,
               rootIme: imeBottom(activity) });
  };
  /** @param {any} e */
  const onProgress = (e) => {
    log.push({ phase: 'progress', windowInsets: e.windowInsets, ime: e.windowInsets ? e.windowInsets.ime.bottom : -1,
               animations: e.animations, states: Array.from(e.animations || [], snap),
               cancelable: e.cancelable, target: e.target === activity,
               isClass: typeof any.WindowInsetsAnimationProgressEvent === 'function' &&
                        e instanceof any.WindowInsetsAnimationProgressEvent,
               rootIme: imeBottom(activity), at: performance.now() });
  };
  /** @param {any} e */
  const onEnd = (e) => {
    log.push({ phase: 'end', animation: e.animation, state: e.animation ? snap(e.animation) : null,
               cancelable: e.cancelable, target: e.target === activity,
               isClass: typeof any.WindowInsetsAnimationEvent === 'function' && e instanceof any.WindowInsetsAnimationEvent,
               rootIme: imeBottom(activity) });
  };
  const onChange = () => { log.push({ phase: 'change', rootIme: imeBottom(activity) }); };

  activity.addEventListener('windowinsetsanimationprepare', onPrepare);
  activity.addEventListener('windowinsetsanimationstart', onStart);
  activity.addEventListener('windowinsetsanimationprogress', onProgress);
  activity.addEventListener('windowinsetsanimationend', onEnd);
  activity.addEventListener('windowinsetschange', onChange);

  activity.contentView = screen;
  await sleep(500);
  log.length = 0;

  // Measured: the animation duration scale (with 0 in developer options the system plays no
  // animation)
  console.log('  量：animatorDurationScale = ' + String(any.application.animatorDurationScale));

  let lastOrder = '';
  /**
   * The events of one animation (not counting windowinsetschange). null if end did not arrive
   * @param {() => void} trigger @param {string} what
   */
  async function capture(trigger, what) {
    log.length = 0;
    trigger();
    const ended = await waitFor(() => log.some((r) => r.phase === 'end'), 6000);
    assert(what + '：来了 windowinsetsanimationend', ended, true);
    await sleep(400);
    const events = log.filter((r) => r.phase !== 'change');
    const order = log.map((r) => (r.phase === 'progress' ? 'p' : r.phase)).join(',')
      .replace(/(p,)+p/g, 'p×n').replace(/^p$/, 'p×1');
    const progressCount = events.filter((r) => r.phase === 'progress').length;
    console.log('  量：' + what + ' 的事件顺序 ' + order + '（progress 一共 ' + progressCount + ' 次）');
    lastOrder = order;
    return ended ? events : null;
  }

  // ===== Show the keyboard =====
  const shown = await capture(() => { field.focus(); }, '弹出键盘');
  /** @type {any} */
  let a = null;
  if (shown !== null) {
    const prepare = shown[0];
    const start = shown[1];
    const end = shown[shown.length - 1];
    const progress = shown.slice(2, -1);
    // windowinsetschange is dispatched synchronously: the system dispatches the end-state insets
    // once after onPrepare and before onStart
    assert('弹出：事件顺序是 prepare、windowinsetschange、start、progress × n、end', lastOrder,
           'prepare,change,start,p×n,end');
    assert('弹出：第一个是 prepare', prepare.phase, 'prepare');
    assert('弹出：第二个是 start', start.phase, 'start');
    assert('弹出：最后一个是 end', end.phase, 'end');
    assert('prepare 是 WindowInsetsAnimationEvent、不可取消、target 是页面',
           [prepare.isClass, prepare.cancelable, prepare.target].join(','), 'true,false,true');
    assert('prepare 和 start 带的是同一个动画对象', prepare.animation === start.animation && prepare.animation != null, true);
    assert('prepare 时系统还没给上下界：lowerBound、upperBound 是 null',
           Array.isArray(prepare.bounds) && prepare.bounds[0] === null && prepare.bounds[1] === null, true);
    assert('prepare 时还是开始时的边衬：读 windowInsets 的 ime 是 0', prepare.rootIme, 0);
    console.log('  量：弹出 prepare 时 ' + JSON.stringify(prepare.state));
    assert('弹出：中间全是 progress，至少 2 次',
           progress.length >= 2 && progress.every((r) => r.phase === 'progress'), true);
    assert('start 是 WindowInsetsAnimationEvent、不可取消、target 是页面',
           [start.isClass, start.cancelable, start.target].join(','), 'true,false,true');
    a = start.animation;
    assert('start 带着 WindowInsetsAnimation', typeof any.WindowInsetsAnimation === 'function' &&
           a instanceof any.WindowInsetsAnimation, true);
    if (a !== null && a !== undefined) {
      assert('types 是冻结的数组，含 ime', Array.isArray(a.types) && Object.isFrozen(a.types) && a.types.includes('ime'), true);
      console.log('  量：弹出键盘的 types = ' + JSON.stringify(a.types) + '，duration = ' + a.duration +
                  ' 毫秒，lowerBound.bottom = ' + (a.lowerBound && a.lowerBound.bottom) +
                  '，upperBound.bottom = ' + (a.upperBound && a.upperBound.bottom) +
                  '，start 时 ' + JSON.stringify(start.state) + '，start 时读 windowInsets 的 ime = ' + start.rootIme);
      assert('duration 是大于 0 的毫秒数', typeof a.duration === 'number' && a.duration > 0, true);
      assert('lowerBound、upperBound 是 Insets', a.lowerBound instanceof Insets && a.upperBound instanceof Insets, true);
      assert('键盘的 lowerBound 底边是 0', a.lowerBound && a.lowerBound.bottom, 0);
      assert('键盘的 upperBound 底边大于 0（键盘的高，dp）', a.upperBound && a.upperBound.bottom > 0, true);
      assert('WindowInsetsAnimation 的字段只读', thrown(() => { a.fraction = 0.5; }), 'TypeError');
      assert('types 只读', thrown(() => { a.types = []; }), 'TypeError');
    }
    assert('progress 都是 WindowInsetsAnimationProgressEvent、不可取消、target 是页面',
           progress.every((r) => r.isClass && r.cancelable === false && r.target), true);
    assert('progress 的 windowInsets 是 WindowInsets', progress.every((r) => r.windowInsets instanceof WindowInsets), true);
    assert('progress 的 animations 冻结、含 start 那个对象（同一个）',
           progress.every((r) => Object.isFrozen(r.animations) && r.animations.includes(a)), true);
    const imes = progress.map((r) => r.ime);
    console.log('  量：弹出时每帧 ime 的底边 ' + imes.map((n) => Math.round(n * 10) / 10).join(' ') +
                '；每帧读 windowInsets 的 ime ' + progress.map((r) => Math.round(r.rootIme * 10) / 10).join(' '));
    const at = progress.map((r) => r.at);
    console.log('  量：相邻两帧隔 ' + at.slice(1).map((t, i) => Math.round(t - at[i])).join(' ') + ' 毫秒');
    assert('弹出：每帧 ime 的底边不减', nonDecreasing(imes), true);
    if (a !== null && a !== undefined && a.upperBound instanceof Insets) {
      const upper = a.upperBound.bottom;
      const lower = a.lowerBound.bottom;
      assert('弹出：最后一帧 ime 的底边是 upperBound 的底边', Math.abs(imes[imes.length - 1] - upper) < 0.01, true);
      const states = progress.map((r) => r.states[r.animations.indexOf(a)]);
      const fr = states.map((s) => s.interpolatedFraction);
      assert('弹出：interpolatedFraction 在 0 到 1 之间、不减', fr.every((f) => f >= 0 && f <= 1) && nonDecreasing(fr), true);
      assert('弹出：fraction 在 0 到 1 之间、不减',
             states.every((s) => s.fraction >= 0 && s.fraction <= 1) && nonDecreasing(states.map((s) => s.fraction)), true);
      // The system takes the value between the bounds by interpolatedFraction, then rounds to
      // pixels: off by less than 1 dp
      assert('弹出：每帧 ime 的底边 = lowerBound + (upperBound − lowerBound) × interpolatedFraction',
             progress.every((r, i) => Math.abs(r.ime - (lower + (upper - lower) * fr[i])) < 1), true);
    }
    assert('end 是 WindowInsetsAnimationEvent、不可取消、target 是页面',
           [end.isClass, end.cancelable, end.target].join(','), 'true,false,true');
    assert('end 带的是 start 那个对象（同一个）', end.animation === a, true);
    console.log('  量：弹出 end 时 ' + JSON.stringify(end.state));
    assert('end 时 fraction 是 1', end.state && end.state.fraction, 1);
    if (a !== null && a !== undefined && a.upperBound instanceof Insets) {
      assert('弹完之后读 windowInsets：ime 的底边是 upperBound 的底边', imeBottom(activity), a.upperBound.bottom);
    }
    const change = log.find((r) => r.phase === 'change');
    if (a !== null && a !== undefined && a.upperBound instanceof Insets) {
      assert('弹出：windowinsetschange 来的时候已经是结束时的边衬（ime 是 upperBound 的底边）',
             change && change.rootIme, a.upperBound.bottom);
    }
  }

  // ===== Hide the keyboard =====
  const hidden = await capture(() => { field.blur(); }, '收起键盘');
  if (hidden !== null) {
    const prepare = hidden[0];
    const start = hidden[1];
    const end = hidden[hidden.length - 1];
    const progress = hidden.slice(2, -1);
    assert('收起：事件顺序是 prepare、windowinsetschange、start、progress × n、end', lastOrder,
           'prepare,change,start,p×n,end');
    assert('收起：prepare、start、progress × n、end',
           prepare.phase === 'prepare' && start.phase === 'start' && end.phase === 'end' && progress.length >= 2 &&
           progress.every((r) => r.phase === 'progress'), true);
    assert('收起：prepare 时读 windowInsets 还是键盘的高（大于 0）', prepare.rootIme > 0, true);
    const change = log.find((r) => r.phase === 'change');
    assert('收起：windowinsetschange 来的时候已经是结束时的边衬（ime 是 0）', change && change.rootIme, 0);
    const b = start.animation;
    assert('收起是新的一次动画（不是弹出那个对象）', b !== a && b !== null && b !== undefined, true);
    if (b !== null && b !== undefined) {
      assert('收起的 types 含 ime', Array.isArray(b.types) && b.types.includes('ime'), true);
      console.log('  量：收起键盘的 types = ' + JSON.stringify(b.types) + '，duration = ' + b.duration +
                  ' 毫秒，lowerBound.bottom = ' + (b.lowerBound && b.lowerBound.bottom) +
                  '，upperBound.bottom = ' + (b.upperBound && b.upperBound.bottom));
    }
    const imes = progress.map((r) => r.ime);
    console.log('  量：收起时每帧 ime 的底边 ' + imes.map((n) => Math.round(n * 10) / 10).join(' '));
    assert('收起：每帧 ime 的底边不增', nonIncreasing(imes), true);
    assert('收起：最后一帧 ime 的底边是 0', imes[imes.length - 1], 0);
    assert('收起：end 带的是 start 那个对象', end.animation === b, true);
    assert('收完之后读 windowInsets：ime 的底边是 0', imeBottom(activity), 0);
  }

  // ===== softInputAdjust: whether the system pushes the window when the keyboard shows =====
  // Measured: by default, when the bottom-most text field takes focus, the system pushes the whole
  // page up by 287 dp (the keyboard is 346 dp tall).
  // When JS moves things out of the keyboard's way itself it has to turn this off first, so the
  // activity has softInputAdjust (the adjust bits of Java's softInputMode)
  const act = /** @type {any} */ (activity);
  assert('softInputAdjust 默认 unspecified', act.softInputAdjust, 'unspecified');

  /**
   * The bottom-most text field takes focus and the keyboard finishes showing: the page's y on
   * screen before and after, then hide the keyboard
   * @param {string} what
   */
  async function pushTest(what) {
    const screenBefore = screen.locationOnScreen;
    const fieldBefore = bottomField.locationOnScreen;
    bottomField.focus();
    const shownUp = await waitFor(() => imeBottom(activity) > 0, 4000);
    await sleep(800);
    const screenAfter = screen.locationOnScreen;
    const fieldAfter = bottomField.locationOnScreen;
    const frame = screen.frame;
    console.log('  量：' + what + '：键盘弹没弹出 ' + shownUp + '，占了底下 ' + imeBottom(activity) +
                ' dp；整页的 y ' + (screenBefore && screenBefore.y) + ' → ' + (screenAfter && screenAfter.y) +
                '；最底下的输入框的 y ' + (fieldBefore && fieldBefore.y) + ' → ' + (fieldAfter && fieldAfter.y) +
                '；整页的高 ' + (frame && frame.height));
    bottomField.blur();
    await waitFor(() => imeBottom(activity) === 0, 4000);
    await sleep(600);
    const screenBack = screen.locationOnScreen;
    return {
      before: screenBefore === null ? NaN : screenBefore.y,
      after: screenAfter === null ? NaN : screenAfter.y,
      back: screenBack === null ? NaN : screenBack.y,
      shownUp,
    };
  }

  const byDefault = await pushTest('默认（unspecified）');
  // The system decides by itself: resize if the page has a visible scrollable container, pan
  // otherwise. This page has none, so it pushes
  assert('默认：最底下的输入框拿到焦点，系统把整页往上推', byDefault.after < byDefault.before - 100, true);
  assert('默认：键盘收起之后整页回到原处', byDefault.back, byDefault.before);

  act.softInputAdjust = 'resize';
  assert("softInputAdjust 写 'resize' 读回 'resize'", act.softInputAdjust, 'resize');
  // All three events are still subscribed at this point
  log.length = 0;
  const byResize = await pushTest('resize');
  assert('resize：键盘照样弹出', byResize.shownUp, true);
  assert('resize：系统不推，整页留在原处', byResize.after, byResize.before);
  assert('resize：照样来 windowinsetsanimationend（弹出、收起各一次）',
         log.filter((r) => r.phase === 'end').length, 2);

  act.softInputAdjust = 'pan';
  assert("softInputAdjust 写 'pan' 读回 'pan'", act.softInputAdjust, 'pan');
  const byPan = await pushTest('pan');
  assert('pan：系统把整页往上推', byPan.after < byPan.before - 100, true);

  act.softInputAdjust = 'nothing';
  assert("softInputAdjust 写 'nothing' 读回 'nothing'", act.softInputAdjust, 'nothing');
  log.length = 0;
  const byNothing = await pushTest('nothing');
  console.log('  量：nothing 时来了几次 windowinsetsanimationend：' + log.filter((r) => r.phase === 'end').length);
  assert('nothing：系统不推，整页留在原处', byNothing.after, byNothing.before);

  assert('softInputAdjust 写错：打警告、值不变',
         warnings(() => { act.softInputAdjust = 'scroll'; }) !== '' && act.softInputAdjust === 'nothing', true);
  act.softInputAdjust = 'unspecified';
  assert("softInputAdjust 写回 'unspecified'", act.softInputAdjust, 'unspecified');
  assert('页面上没有 Java 的 setSoftInputMode、softInputMode',
         'setSoftInputMode' in activity || 'softInputMode' in activity, false);

  // ===== Subscribe to end only: the animation object still carries the bounds =====
  activity.removeEventListener('windowinsetsanimationprepare', onPrepare);
  activity.removeEventListener('windowinsetsanimationstart', onStart);
  activity.removeEventListener('windowinsetsanimationprogress', onProgress);
  log.length = 0;
  field.focus();
  assert('只订 end：弹出键盘来了 end', await waitFor(() => log.some((r) => r.phase === 'end'), 6000), true);
  const onlyEnd = log.filter((r) => r.phase !== 'change');
  assert('只订 end：没有 prepare、start、progress', onlyEnd.every((r) => r.phase === 'end'), true);
  const c = onlyEnd.length > 0 ? onlyEnd[0].animation : null;
  assert('只订 end：end 带的动画对象有 upperBound（底边大于 0）',
         c !== null && c !== undefined && c.upperBound instanceof Insets && c.upperBound.bottom > 0, true);
  field.blur();
  await waitFor(() => imeBottom(activity) === 0, 4000);
  await sleep(400);

  // ===== Unsubscribe from everything: nothing comes any more =====
  activity.removeEventListener('windowinsetsanimationend', onEnd);
  log.length = 0;
  field.focus();
  await waitFor(() => imeBottom(activity) > 0, 4000);
  await sleep(800);
  assert('全退订之后弹出键盘：四个事件都不来', log.filter((r) => r.phase !== 'change').length, 0);
  field.blur();
  await waitFor(() => imeBottom(activity) === 0, 4000);
  await sleep(300);

  activity.removeEventListener('windowinsetschange', onChange);
  activity.contentView = null;
  await sleep(200);
}
