// Screenshot detection (Android 14 and later): the activity's screenshot event.
//
// - A plain Event, dispatched on the next turn, not cancelable. The runtime registers with the
//   system when the first listener is added and unregisters when the last one is removed.
// - The system tells after the screenshot was taken and cannot be stopped by it.
// - It needs the normal permission android.permission.DETECT_SCREEN_CAPTURE in the manifest; this
//   App declares it in nacre.config.json's permissions. Without it, adding a listener logs a warning
//   (not checked here: the manifest is fixed for the run).
// - Only screenshots the user takes the system's way count; the runner presses the system's
//   screenshot key (KEYCODE_SYSRQ) and deletes the screenshots it made when the script exits.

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
 * @param {import("../main.js").StepContext} ctx
 */
export async function stepScreenshot(ctx) {
  const { assert, activity } = ctx;
  console.log('--- 截屏检测 ---');
  if (activity === undefined) {
    assert('有页面', false, true);
    return;
  }
  if (Build.VERSION.SDK_INT < 34) {
    console.log('  （Android 13 及以下没有截屏检测，跳过）');
    return;
  }
  // Something on screen, so that the activity is visible
  const label = new TextView();
  label.text = '截屏检测';
  activity.contentView = label;

  /** @type {Event[]} */
  const seen = [];
  /** @param {Event} e */
  const first = (e) => { seen.push(e); };
  assert('声明了权限，订的时候没有警告', warnings(() => activity.addEventListener('screenshot', first)), '');
  request('key sysrq');
  assert('5 秒内收到 screenshot', await waitFor(() => seen.length > 0, 5000), true);
  const e = seen[0];
  if (e !== undefined) {
    assert('screenshot 是普通的 Event', e.constructor === Event, true);
    assert('screenshot 不可取消', e.cancelable, false);
    assert('screenshot 发在页面上', e.target === activity, true);
  }
  activity.removeEventListener('screenshot', first);
  // The screenshot preview leaves by itself after a few seconds
  await sleep(4000);

  // Removing the last listener unregisters; adding one again registers again
  /** @type {Event[]} */
  const again = [];
  activity.addEventListener('screenshot', (/** @type {Event} */ e) => { again.push(e); }, { once: true });
  request('key sysrq');
  assert('拿掉再订，又收得到', await waitFor(() => again.length > 0, 5000), true);
  assert('拿掉的那个监听器没再收到', seen.length, 1);
  await sleep(4000);
  activity.contentView = null;
}
