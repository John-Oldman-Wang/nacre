// Receiving rich content (Android 12 and later): a keyboard sending an image, pasting, dropping.
// View's receiveContentMimeTypes (state), the receivecontent event (ReceiveContentEvent), and
// performReceiveContent(); application.contentResolver, which reads the content:// addresses such
// content comes as.
//
// - receiveContentMimeTypes: a list of MIME types, read back as a frozen copy, default []. Not a
//   list throws TypeError, and so does an empty string in it; a type starting with '*' ('*/*') logs
//   a warning and leaves the value as it was (Android does not take it).
// - receivecontent: dispatched on the spot, not cancelable. clip, source, isPlainTextRequested,
//   linkUri; remaining is writable and starts as clip: what the listener leaves in it goes back to
//   the view's default handling (a text field inserts text), null means the listener took it all.
// - performReceiveContent({ clip, source, isPlainTextRequested, linkUri }) hands the view a piece
//   of content as if the user had (an App's own "paste" button); returns what is left, or null.
//   InvalidStateError while the view is free.
// - contentResolver.getType(uri), contentResolver.read(uri) (a Blob; NotFoundError when there is
//   nothing there).
//
// Pasting is checked for real: the step puts text on the clipboard and the runner presses the paste
// key (KEYCODE_PASTE); the clipboard is put back at the end. A keyboard sending an image needs a
// keyboard that does, which the run does not use.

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
 * Why the Promise was rejected: "没拒" (not rejected) if it was fulfilled, the error's name if it was
 * rejected; "当场抛了" (threw on the spot) if no Promise was returned
 * @param {() => Promise<unknown>} fn
 */
async function rejected(fn) {
  let p;
  try {
    p = fn();
  } catch (err) {
    return '当场抛了 ' + (err instanceof Error ? err.name : typeof err);
  }
  try {
    await p;
    return '没拒';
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

/** @param {string} what */
const request = (what) => { console.log('[acceptance] ' + what); };

/**
 * performReceiveContent, which only Android 12 and later have
 * @param {View} view
 * @param {Parameters<NonNullable<View['performReceiveContent']>>[0]} options
 */
function receive(view, options) {
  const fn = view.performReceiveContent;
  if (fn === undefined) throw new TypeError('performReceiveContent is missing');
  return fn.call(view, options);
}

/**
 * @param {import("../main.js").StepContext} ctx
 */
export async function stepReceiveContent(ctx) {
  const { assert, activity } = ctx;
  console.log('--- 接收富内容 ---');
  /** @type {any} */
  let bad;
  if (Build.VERSION.SDK_INT < 31) {
    assert('Android 11 上没有 receiveContentMimeTypes', 'receiveContentMimeTypes' in View.prototype, false);
    assert('Android 11 上没有 performReceiveContent', 'performReceiveContent' in View.prototype, false);
    return;
  }
  if (activity === undefined) {
    assert('有页面', false, true);
    return;
  }

  // ---- receiveContentMimeTypes ----
  const edit = new EditText();
  assert('receiveContentMimeTypes 默认是空数组',
         Array.isArray(edit.receiveContentMimeTypes) && edit.receiveContentMimeTypes.length === 0, true);
  assert('读出来是冻结的', Object.isFrozen(edit.receiveContentMimeTypes), true);
  const types = ['image/*', 'text/*'];
  edit.receiveContentMimeTypes = types;
  assert('写什么读回什么', edit.receiveContentMimeTypes.join(','), 'image/*,text/*');
  assert('读回的是副本', edit.receiveContentMimeTypes !== types, true);
  assert('读回的副本是冻结的', Object.isFrozen(edit.receiveContentMimeTypes), true);
  let warned = warnings(() => { edit.receiveContentMimeTypes = ['image/png', '*/*']; });
  assert("有 '*/*' 打一条警告", warned.includes('receiveContentMimeTypes'), true);
  assert("有 '*/*' 时整次不生效", edit.receiveContentMimeTypes.join(','), 'image/*,text/*');
  bad = 'image/*';
  assert('写字符串抛 TypeError', thrown(() => { edit.receiveContentMimeTypes = bad; }), 'TypeError');
  bad = null;
  assert('写 null 抛 TypeError', thrown(() => { edit.receiveContentMimeTypes = bad; }), 'TypeError');
  assert('有空字符串抛 TypeError', thrown(() => { edit.receiveContentMimeTypes = ['']; }), 'TypeError');
  const clip = new ClipData({ items: [{ text: 'hello' }] });
  assert('自由的视图 performReceiveContent 抛 InvalidStateError',
         thrown(() => receive(edit, { clip })), 'InvalidStateError');

  // ---- Attached ----
  const plain = new EditText();
  const box = new View();
  const form = new LinearLayout();
  form.orientation = 'vertical';
  form.addView(edit);
  form.addView(plain);
  form.addView(box);
  activity.contentView = form;

  // No types: the view's own handling (a text field inserts the text, a plain view takes nothing)
  assert('没设类型的输入框：自己插进去，什么都不剩',
         receive(plain, { clip: new ClipData({ items: [{ text: 'abc' }] }) }), null);
  assert('插进去了', plain.text, 'abc');
  const leftOver = receive(box, { clip });
  assert('普通视图不收，原样剩下', leftOver instanceof ClipData && leftOver.items[0].text === 'hello', true);

  // A listener that does nothing: everything goes to the default handling
  /** @type {ReceiveContentEvent[]} */
  const got = [];
  /** @type {(e: ReceiveContentEvent) => void} */
  let handle = () => {};
  edit.addEventListener('receivecontent', (e) => { got.push(e); handle(e); });
  edit.text = '';
  const left = receive(edit, { clip });
  assert('receivecontent 当场派发', got.length, 1);
  const e = got[0];
  if (e !== undefined) {
    const EventClass = ReceiveContentEvent;
    assert('事件是 ReceiveContentEvent', EventClass !== undefined && e instanceof EventClass, true);
    assert('不可取消', e.cancelable, false);
    assert('clip 是 ClipData', e.clip instanceof ClipData, true);
    assert('clip 里是给的内容', e.clip.items[0].text, 'hello');
    assert("source 默认是 'app'", e.source, 'app');
    assert('isPlainTextRequested 默认是 false', e.isPlainTextRequested, false);
    assert('linkUri 默认是 null', e.linkUri, null);
    assert('remaining 一开始就是 clip', e.remaining, e.clip);
  }
  assert('监听器没动 remaining：交回输入框插进去', edit.text, 'hello');
  assert('输入框都插进去了，什么都不剩', left, null);

  // The listener takes it all
  handle = (ev) => { ev.remaining = null; };
  edit.text = '';
  assert('监听器写 null：什么都不剩', receive(edit, { clip }), null);
  assert('监听器全拿了，输入框没插', edit.text, '');

  // The listener hands back something else
  handle = (ev) => { ev.remaining = new ClipData({ items: [{ text: 'X' }] }); };
  assert('监听器写别的：交回的是它写的', (receive(edit, { clip }), edit.text), 'X');

  // A wrong value for remaining
  /** @type {string[]} */
  const writes = [];
  handle = (ev) => { writes.push(thrown(() => { /** @type {any} */ (ev).remaining = 5; })); };
  receive(edit, { clip });
  assert('remaining 写不是 ClipData 的值抛 TypeError', writes[0], 'TypeError');

  // Options
  handle = () => {};
  receive(edit, { clip, source: 'clipboard', isPlainTextRequested: true, linkUri: 'https://example.com/' });
  const last = got[got.length - 1];
  assert('source 照给的', last.source, 'clipboard');
  assert('isPlainTextRequested 照给的', last.isPlainTextRequested, true);
  assert('linkUri 照给的', last.linkUri, 'https://example.com/');
  bad = { clip, source: 'keyboard' };
  assert('source 写错抛 TypeError', thrown(() => receive(edit, bad)), 'TypeError');
  bad = {};
  assert('没给 clip 抛 TypeError', thrown(() => receive(edit, bad)), 'TypeError');
  bad = { clip: { items: [{ text: 'x' }] } };
  assert('clip 不是 ClipData 抛 TypeError', thrown(() => receive(edit, bad)), 'TypeError');
  bad = edit;
  assert('没给参数抛 TypeError', thrown(() => bad.performReceiveContent()), 'TypeError');

  // ===== ReceiveContentEvent's constructor =====
  // clip and source have no sensible default: required, like the other event classes' such fields
  const Ctor = ReceiveContentEvent;
  assert('ReceiveContentEvent 在全局', typeof Ctor, 'function');
  if (Ctor !== undefined) {
    const made = new Ctor('receivecontent', { clip, source: 'clipboard' });
    assert('new 出来的 clip 照给的', made.clip, clip);
    assert('new 出来的 source 照给的', made.source, 'clipboard');
    assert('new 出来的 isPlainTextRequested 默认 false', made.isPlainTextRequested, false);
    assert('new 出来的 linkUri 默认 null', made.linkUri, null);
    assert('new 出来的 remaining 一开始是 clip', made.remaining, clip);
    assert('new 出来的默认不可取消', made.cancelable, false);
    bad = { source: 'app' };
    assert('构造时没给 clip 抛 TypeError', thrown(() => new Ctor('x', bad)), 'TypeError');
    bad = { clip };
    assert('构造时没给 source 抛 TypeError', thrown(() => new Ctor('x', bad)), 'TypeError');
    bad = { clip, source: 'keyboard' };
    assert('构造时 source 写错抛 TypeError', thrown(() => new Ctor('x', bad)), 'TypeError');
    bad = { clip: 'hello', source: 'app' };
    assert('构造时 clip 不是 ClipData 抛 TypeError', thrown(() => new Ctor('x', bad)), 'TypeError');
  }

  // Pasting for real: the system hands the clipboard to the view with source 'clipboard'
  const clipboard = application.clipboardManager;
  const saved = clipboard.primaryClip;
  clipboard.primaryClip = new ClipData({ items: [{ text: 'pasted' }] });
  const before = got.length;
  edit.text = '';
  edit.focus();
  await sleep(300);
  request('key paste');
  assert('按粘贴键收到 receivecontent', await waitFor(() => got.length > before, 5000), true);
  const pasted = got[got.length - 1];
  if (got.length > before) {
    assert("粘贴的 source 是 'clipboard'", pasted.source, 'clipboard');
    assert('粘贴的内容是剪贴板上的', pasted.clip.items[0].text, 'pasted');
    assert('粘贴之后输入框里是它', edit.text, 'pasted');
  }
  clipboard.primaryClip = saved;
  edit.blur();
  activity.contentView = null;

  // ---- contentResolver ----
  const resolver = application.contentResolver;
  assert('application.contentResolver 是 ContentResolver', resolver instanceof ContentResolver, true);
  assert('每次读到同一个', application.contentResolver === resolver, true);
  bad = ContentResolver;
  assert('new ContentResolver 抛 TypeError', thrown(() => new bad()), 'TypeError');
  assert('不是 content:// 的地址 getType 是 null', resolver.getType('https://example.com/a.png'), null);
  const settingsType = resolver.getType('content://settings/system');
  console.log('  content://settings/system 的类型：' + settingsType);
  assert('getType 给字符串或 null', settingsType === null || typeof settingsType === 'string', true);
  bad = resolver;
  assert('getType 没给参数抛 TypeError', thrown(() => bad.getType()), 'TypeError');
  const icon = await resolver.read('android.resource://android/drawable/ic_menu_add');
  assert('read 给的是 Blob', icon instanceof Blob, true);
  assert('读到了内容', icon.size > 0, true);
  assert('没有这个提供者以 NotFoundError 被拒',
         await rejected(() => resolver.read('content://nacre.nope/x')), 'NotFoundError');
  assert('提供者不给文件以 NotFoundError 被拒',
         await rejected(() => resolver.read('content://settings/system/font_scale')), 'NotFoundError');
  assert('read 没给参数以 TypeError 被拒', await rejected(() => bad.read()), 'TypeError');
}
