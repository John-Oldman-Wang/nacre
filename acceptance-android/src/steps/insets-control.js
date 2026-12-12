// Interactive window insets animation control: WindowInsetsController.controlWindowInsetsAnimation()
// and WindowInsetsAnimationController (Android's android.view.WindowInsetsAnimationController).

/**
 * What was thrown: "not thrown" if nothing was thrown, otherwise the error's name.
 * @param {() => unknown} fn
 */
function thrown(fn) {
  try {
    fn();
    return 'not thrown';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/**
 * Awaits a Promise and returns the rejection error name, or 'resolved' if it fulfilled.
 * @param {Promise<unknown>} promise
 * @returns {Promise<string>}
 */
async function rejectedName(promise) {
  try {
    await promise;
    return 'resolved';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/**
 * Awaits a Promise and returns { ok: true, value } or { ok: false, name, error }.
 * @template T
 * @param {Promise<T>} promise
 * @returns {Promise<{ ok: true, value: T } | { ok: false, name: string, error: unknown }>}
 */
async function settle(promise) {
  try {
    return { ok: true, value: await promise };
  } catch (err) {
    return { ok: false, name: err instanceof Error ? err.name : typeof err, error: err };
  }
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Waits until fn() is true, for at most ms milliseconds.
 * @param {() => boolean} fn
 * @param {number} ms
 */
async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await sleep(50);
  }
  return fn();
}

/** @param {import('../main.js').StepContext} ctx */
export async function stepInsetsControl(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  if (activity === undefined) return;
  console.log('  --- 交互式键盘动画控制 ---');
  const anyGlobal = /** @type {any} */ (globalThis);
  const wic = activity.windowInsetsController;
  const anyWic = /** @type {any} */ (wic);

  // ===== Class & constructor =====
  assert('WindowInsetsAnimationController exists globally', typeof anyGlobal.WindowInsetsAnimationController, 'function');
  assert('WindowInsetsAnimationController extends EventTarget',
         anyGlobal.WindowInsetsAnimationController.prototype instanceof EventTarget, true);
  assert('new WindowInsetsAnimationController() throws TypeError',
         thrown(() => new anyGlobal.WindowInsetsAnimationController()), 'TypeError');
  assert('controlWindowInsetsAnimation exists on WindowInsetsController',
         typeof wic.controlWindowInsetsAnimation, 'function');

  // ===== Argument validation & rejections =====
  assert('missing types rejects with TypeError',
         await rejectedName(anyWic.controlWindowInsetsAnimation()), 'TypeError');
  assert('invalid this rejects with TypeError',
         await rejectedName(anyWic.controlWindowInsetsAnimation.call({}, ['ime'])), 'TypeError');
  assert('string types rejects with TypeError',
         await rejectedName(anyWic.controlWindowInsetsAnimation('ime')), 'TypeError');
  assert('null types rejects with TypeError',
         await rejectedName(anyWic.controlWindowInsetsAnimation(null)), 'TypeError');
  assert('unknown type rejects with TypeError',
         await rejectedName(anyWic.controlWindowInsetsAnimation(['unknown'])), 'TypeError');
  assert('uncontrollable type systemGestures rejects with TypeError',
         await rejectedName(wic.controlWindowInsetsAnimation(['systemGestures'])), 'TypeError');

  assert('non-object options rejects with TypeError',
         await rejectedName(anyWic.controlWindowInsetsAnimation(['ime'], 'fast')), 'TypeError');
  assert('NaN duration rejects with TypeError',
         await rejectedName(wic.controlWindowInsetsAnimation(['ime'], { duration: NaN })), 'TypeError');
  assert('Infinity duration rejects with TypeError',
         await rejectedName(wic.controlWindowInsetsAnimation(['ime'], { duration: Infinity })), 'TypeError');
  assert('duration < -1 rejects with RangeError',
         await rejectedName(wic.controlWindowInsetsAnimation(['ime'], { duration: -2 })), 'RangeError');
  assert('invalid interpolator rejects with TypeError',
         await rejectedName(anyWic.controlWindowInsetsAnimation(['ime'], { interpolator: {} })), 'TypeError');
  assert('invalid signal rejects with TypeError',
         await rejectedName(anyWic.controlWindowInsetsAnimation(['ime'], { signal: {} })), 'TypeError');

  // ===== Pre-aborted AbortSignal =====
  const preAborted = new AbortController();
  preAborted.abort();
  const preRes = await settle(wic.controlWindowInsetsAnimation(['ime'], { signal: preAborted.signal }));
  assert('already aborted signal rejects with AbortError', !preRes.ok && preRes.name === 'AbortError', true);
  assert('already aborted signal rejects with signal.reason', !preRes.ok && preRes.error === preAborted.signal.reason, true);

  // ===== Destroyed activity =====
  if (ctx.destroyedActivity !== undefined) {
    const destroyedWic = ctx.destroyedActivity.windowInsetsController;
    const destroyedRes = await settle(destroyedWic.controlWindowInsetsAnimation(['ime']));
    assert('destroyed activity rejects with InvalidStateError',
           !destroyedRes.ok && destroyedRes.name === 'InvalidStateError', true);
  }

  // ===== Setup UI with EditText =====
  const screen = new LinearLayout();
  screen.orientation = 'vertical';
  const field = new EditText();
  field.hint = 'Interactive keyboard control';
  field.layout.width = 'matchParent';
  field.layout.height = 56;
  screen.addView(field);
  activity.softInputAdjust = 'resize';
  activity.contentView = screen;
  await sleep(300);

  // Focus the EditText so the window has an input target for IME control
  field.focus();
  await waitFor(() => {
    const insets = activity.windowInsets;
    return insets !== null && insets.ime.bottom > 0;
  }, 4000);
  await sleep(300);

  // ===== Abort while pending before onReady =====
  {
    const ac = new AbortController();
    const pending = wic.controlWindowInsetsAnimation(['ime'], { duration: -1, signal: ac.signal });
    ac.abort();
    const res = await settle(pending);
    assert('signal aborted before ready rejects with AbortError', !res.ok && res.name === 'AbortError', true);
  }

  // ===== Full controller lifecycle: setInsetsAndAlpha + finish =====
  const ctrlRes = await settle(wic.controlWindowInsetsAnimation(['ime'], {
    duration: 200,
    interpolator: new LinearInterpolator(),
  }));
  assert('controlWindowInsetsAnimation resolves with WindowInsetsAnimationController',
         ctrlRes.ok && ctrlRes.value instanceof anyGlobal.WindowInsetsAnimationController, true);

  if (ctrlRes.ok) {
    const ctrl = ctrlRes.value;
    const anyCtrl = /** @type {any} */ (ctrl);

    assert('types is frozen array containing ime',
           Array.isArray(ctrl.types) && Object.isFrozen(ctrl.types) && ctrl.types.includes('ime'), true);
    assert('shownStateInsets is Insets', ctrl.shownStateInsets instanceof Insets, true);
    assert('hiddenStateInsets is Insets', ctrl.hiddenStateInsets instanceof Insets, true);
    assert('currentInsets is Insets', ctrl.currentInsets instanceof Insets, true);
    assert('shownStateInsets.bottom >= hiddenStateInsets.bottom',
           ctrl.shownStateInsets.bottom >= ctrl.hiddenStateInsets.bottom, true);
    assert('currentAlpha is number in [0, 1]',
           typeof ctrl.currentAlpha === 'number' && ctrl.currentAlpha >= 0 && ctrl.currentAlpha <= 1, true);
    assert('currentFraction is number in [0, 1]',
           typeof ctrl.currentFraction === 'number' && ctrl.currentFraction >= 0 && ctrl.currentFraction <= 1, true);
    assert('isReady is true initially', ctrl.isReady, true);
    assert('isFinished is false initially', ctrl.isFinished, false);
    assert('isCancelled is false initially', ctrl.isCancelled, false);
    assert('hasZeroInsetsException is boolean', typeof ctrl.hasZeroInsetsException, 'boolean');

    // Readonly properties
    assert('types is readonly', thrown(() => { anyCtrl.types = []; }), 'TypeError');
    assert('isReady is readonly', thrown(() => { anyCtrl.isReady = false; }), 'TypeError');
    assert('currentInsets is readonly', thrown(() => { anyCtrl.currentInsets = null; }), 'TypeError');

    // setInsetsAndAlpha argument checks
    assert('setInsetsAndAlpha missing arg throws TypeError',
           thrown(() => anyCtrl.setInsetsAndAlpha()), 'TypeError');
    assert('setInsetsAndAlpha null insets throws TypeError',
           thrown(() => anyCtrl.setInsetsAndAlpha(null)), 'TypeError');
    assert('setInsetsAndAlpha non-finite bottom throws TypeError',
           thrown(() => ctrl.setInsetsAndAlpha({ bottom: NaN })), 'TypeError');
    assert('setInsetsAndAlpha alpha < 0 throws RangeError',
           thrown(() => ctrl.setInsetsAndAlpha({ bottom: 0 }, -0.1, 0)), 'RangeError');
    assert('setInsetsAndAlpha alpha > 1 throws RangeError',
           thrown(() => ctrl.setInsetsAndAlpha({ bottom: 0 }, 1.1, 0)), 'RangeError');
    assert('setInsetsAndAlpha fraction < 0 throws RangeError',
           thrown(() => ctrl.setInsetsAndAlpha({ bottom: 0 }, 1, -0.1)), 'RangeError');
    assert('setInsetsAndAlpha fraction > 1 throws RangeError',
           thrown(() => ctrl.setInsetsAndAlpha({ bottom: 0 }, 1, 1.1)), 'RangeError');

    // Valid setInsetsAndAlpha calls
    const midBottom = (ctrl.hiddenStateInsets.bottom + ctrl.shownStateInsets.bottom) / 2;
    ctrl.setInsetsAndAlpha({ bottom: midBottom }, 0.5, 0.5);
    assert('currentAlpha updated to 0.5', Math.abs(ctrl.currentAlpha - 0.5) < 0.01, true);
    assert('currentFraction updated to 0.5', Math.abs(ctrl.currentFraction - 0.5) < 0.01, true);

    ctrl.setInsetsAndAlpha(ctrl.shownStateInsets);
    assert('default alpha is 1', ctrl.currentAlpha, 1);
    assert('default fraction is 0', ctrl.currentFraction, 0);

    // Finish lifecycle
    /** @type {Event[]} */
    const finishEvents = [];
    ctrl.addEventListener('finish', (/** @type {Event} */ e) => finishEvents.push(e));
    assert('finish missing arg throws TypeError', thrown(() => anyCtrl.finish()), 'TypeError');

    ctrl.finish(false);
    assert('isFinished is true after finish()', ctrl.isFinished, true);
    assert('isReady is false after finish()', ctrl.isReady, false);
    assert('isCancelled is false after finish()', ctrl.isCancelled, false);
    assert('finish() again throws InvalidStateError', thrown(() => ctrl.finish(false)), 'InvalidStateError');
    assert('setInsetsAndAlpha after finish() throws InvalidStateError',
           thrown(() => ctrl.setInsetsAndAlpha({ bottom: 0 })), 'InvalidStateError');

    assert('finish event dispatched', await waitFor(() => finishEvents.length === 1, 2000), true);
    if (finishEvents.length > 0) {
      assert('finish event is Event', finishEvents[0] instanceof Event, true);
      assert('finish event type is finish', finishEvents[0].type, 'finish');
      assert('finish event target is controller', finishEvents[0].target === ctrl, true);
      assert('finish event is not cancelable', finishEvents[0].cancelable, false);
    }
  }

  // ===== Cancel via AbortSignal after ready =====
  await sleep(300);
  const cancelAc = new AbortController();
  const cancelRes = await settle(wic.controlWindowInsetsAnimation(['ime'], {
    duration: null,
    interpolator: null,
    signal: cancelAc.signal,
  }));
  assert('controlWindowInsetsAnimation with null options fields resolves', cancelRes.ok, true);
  if (cancelRes.ok) {
    const ctrl2 = cancelRes.value;
    /** @type {Event[]} */
    const cancelEvents = [];
    ctrl2.addEventListener('cancel', (/** @type {Event} */ e) => cancelEvents.push(e));
    cancelAc.abort();
    assert('cancel event dispatched after signal.abort()', await waitFor(() => cancelEvents.length === 1, 2000), true);
    assert('isCancelled is true after abort', ctrl2.isCancelled, true);
    assert('isReady is false after abort', ctrl2.isReady, false);
    assert('isFinished is false after abort', ctrl2.isFinished, false);
    assert('setInsetsAndAlpha after cancel throws InvalidStateError',
           thrown(() => ctrl2.setInsetsAndAlpha({ bottom: 0 })), 'InvalidStateError');
    assert('finish after cancel throws InvalidStateError',
           thrown(() => ctrl2.finish(false)), 'InvalidStateError');
    if (cancelEvents.length > 0) {
      assert('cancel event target is controller', cancelEvents[0].target === ctrl2, true);
    }
  }

  // Cleanup
  field.blur();
  await waitFor(() => {
    const insets = activity.windowInsets;
    return insets === null || insets.ime.bottom === 0;
  }, 4000);
  activity.softInputAdjust = 'unspecified';
  activity.contentView = null;
  await sleep(200);
}
