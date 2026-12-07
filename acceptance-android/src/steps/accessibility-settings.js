// The user's accessibility settings on application.accessibilityManager (AccessibilityManager):
// the color and thickness of the screen reader's focus box (Android 12 and later), whether audio
// description is requested (Android 13 and later), whether high contrast text is on (Android 16 and
// later), and the change events of the last two.
//
// They ask the system on every read. The two with change events are switched for real with the
// runner's "audiodescription on / off" and "highcontrast on / off" (these change the phone's
// settings, restored when the script exits); the events have no data and are dispatched on the next
// turn. The focus box has no change notification in Java, so it has no event either. Members that
// only exist from a later Android are missing on older systems.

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

/** @param {{ assert: (name: string, actual: unknown, expected: unknown) => void }} ctx */
export async function stepAccessibilitySettings(ctx) {
  const { assert } = ctx;
  const sdk = Build.VERSION.SDK_INT;
  const manager = application.accessibilityManager;
  const any = /** @type {any} */ (manager);

  // ---- The screen reader's focus box (Android 12 and later) ----
  assert('Android 12 起有 accessibilityFocusColor', 'accessibilityFocusColor' in manager, sdk >= 31);
  assert('Android 12 起有 accessibilityFocusStrokeWidth', 'accessibilityFocusStrokeWidth' in manager, sdk >= 31);
  if ('accessibilityFocusColor' in manager) {
    const color = manager.accessibilityFocusColor;
    console.log('  实测：读屏焦点框的颜色 ' + color + '，粗细 ' + manager.accessibilityFocusStrokeWidth + ' dp');
    assert('accessibilityFocusColor 是 #rrggbb 或 #rrggbbaa 的小写字符串',
           typeof color === 'string' && /^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(color), true);
    const width = manager.accessibilityFocusStrokeWidth;
    assert('accessibilityFocusStrokeWidth 是大于 0 的数（dp）', typeof width === 'number' && width > 0, true);
    assert('accessibilityFocusColor 只读', thrown(() => { any.accessibilityFocusColor = '#ff0000'; }), 'TypeError');
    assert('accessibilityFocusStrokeWidth 只读', thrown(() => { any.accessibilityFocusStrokeWidth = 4; }), 'TypeError');
  }

  // ---- Audio description (Android 13 and later) ----
  assert('Android 13 起有 isAudioDescriptionRequested', 'isAudioDescriptionRequested' in manager, sdk >= 33);
  if ('isAudioDescriptionRequested' in manager) {
    assert('一开始没要口述影像', manager.isAudioDescriptionRequested, false);
    assert('isAudioDescriptionRequested 只读', thrown(() => { any.isAudioDescriptionRequested = true; }), 'TypeError');
    /** @type {Event[]} */
    const events = [];
    /** @param {Event} e */
    const listener = (e) => { events.push(e); };
    manager.addEventListener('audiodescriptionrequestedchange', listener);
    request('audiodescription on');
    assert('打开口述影像：来了 audiodescriptionrequestedchange', await waitFor(() => events.length >= 1, 8000), true);
    assert('打开之后 isAudioDescriptionRequested 是 true', manager.isAudioDescriptionRequested, true);
    assert('audiodescriptionrequestedchange 是普通的 Event',
           events.length > 0 && Object.getPrototypeOf(events[0]) === Event.prototype, true);
    request('audiodescription off');
    assert('关掉口述影像：又来了一次', await waitFor(() => events.length >= 2, 8000), true);
    assert('关掉之后 isAudioDescriptionRequested 是 false', manager.isAudioDescriptionRequested, false);
    manager.removeEventListener('audiodescriptionrequestedchange', listener);
    request('audiodescription on');
    await sleep(1500);
    assert('摘掉监听器之后不再收到', events.length, 2);
    request('audiodescription off');
    await sleep(1000);
  }

  // ---- High contrast text (Android 16 and later) ----
  assert('Android 16 起有 isHighContrastTextEnabled', 'isHighContrastTextEnabled' in manager, sdk >= 36);
  if ('isHighContrastTextEnabled' in manager) {
    assert('一开始没开高对比度文字', manager.isHighContrastTextEnabled, false);
    assert('isHighContrastTextEnabled 只读', thrown(() => { any.isHighContrastTextEnabled = true; }), 'TypeError');
    /** @type {Event[]} */
    const events = [];
    /** @param {Event} e */
    const listener = (e) => { events.push(e); };
    manager.addEventListener('highcontrasttextenabledchange', listener);
    request('highcontrast on');
    assert('打开高对比度文字：来了 highcontrasttextenabledchange', await waitFor(() => events.length >= 1, 8000), true);
    assert('打开之后 isHighContrastTextEnabled 是 true', manager.isHighContrastTextEnabled, true);
    assert('highcontrasttextenabledchange 是普通的 Event',
           events.length > 0 && Object.getPrototypeOf(events[0]) === Event.prototype, true);
    request('highcontrast off');
    assert('关掉高对比度文字：又来了一次', await waitFor(() => events.length >= 2, 8000), true);
    assert('关掉之后 isHighContrastTextEnabled 是 false', manager.isHighContrastTextEnabled, false);
    manager.removeEventListener('highcontrasttextenabledchange', listener);
  }
}
