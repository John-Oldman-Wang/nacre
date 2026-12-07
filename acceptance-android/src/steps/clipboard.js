// The clipboard: application.clipboardManager (ClipboardManager), ClipData and ClipDescription.
//
// ClipboardManager is one per process and can't be new'd. What is on the clipboard is
// primaryClip: reading it fetches the content (from Android 12, when the content came from another
// app the system shows "pasted from your clipboard"; when the App does not have focus it reads
// null); writing a ClipData puts it on the clipboard, writing null clears it.
// primaryClipDescription describes what is there without fetching it (null when empty). Every
// change fires primaryclipchange (no data, dispatched on the next turn).
//
// ClipData and ClipDescription are values: frozen, every read of primaryClip gives a new
// ClipData. JS builds a ClipData with new ClipData({ label, items, isSensitive }), each item has
// text, htmlText or uri (a string); htmlText needs text too (the plain text for receivers that
// don't read HTML). The MIME types are worked out from the items. Not provided: items that carry
// an Intent; Java's newPlainText / newHtmlText / newRawUri (the constructor covers them);
// hasPrimaryClip() (primaryClipDescription !== null); clearPrimaryClip() (primaryClip = null).
//
// This step overwrites the phone's clipboard and puts back what was there at the end.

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

/**
 * @param {import('../main.js').StepContext} ctx
 */
export async function stepClipboard(ctx) {
  const { assert } = ctx;
  console.log('  --- 剪贴板 ---');
  /** @type {any} */
  const g = globalThis;
  assert('有 ClipboardManager、ClipData、ClipDescription 三个类',
         [g.ClipboardManager, g.ClipData, g.ClipDescription].every((c) => typeof c === 'function'), true);
  if (typeof g.ClipboardManager !== 'function' || typeof g.ClipData !== 'function') return;
  /** @type {any} */
  const app = application;
  const cm = app.clipboardManager;
  assert('application.clipboardManager 是 ClipboardManager', cm instanceof g.ClipboardManager, true);
  assert('ClipboardManager 继承 EventTarget', cm instanceof EventTarget, true);
  assert('每次读到的是同一个对象', app.clipboardManager === cm, true);
  assert('new ClipboardManager() 抛 TypeError', thrown(() => new g.ClipboardManager()), 'TypeError');
  assert('new ClipDescription() 抛 TypeError', thrown(() => new g.ClipDescription()), 'TypeError');

  // ---- Building a ClipData ----
  const plain = new g.ClipData({ label: '订单号', items: [{ text: 'A-1024' }] });
  assert('ClipData 是冻结的', Object.isFrozen(plain), true);
  assert('description 是 ClipDescription', plain.description instanceof g.ClipDescription, true);
  assert('label', plain.description.label, '订单号');
  assert('纯文字的 MIME 类型', plain.description.mimeTypes.join(','), 'text/plain');
  assert('items 是冻结的数组', Array.isArray(plain.items) && Object.isFrozen(plain.items), true);
  assert('一项的三个字段', JSON.stringify(plain.items[0]), '{"text":"A-1024","htmlText":null,"uri":null}');
  assert('项是冻结的', Object.isFrozen(plain.items[0]), true);
  assert('还没放上剪贴板：timestamp 是 null', plain.description.timestamp, null);
  assert('isSensitive 默认 false', plain.description.isSensitive, false);
  const html = new g.ClipData({ label: null, items: [{ text: '粗体', htmlText: '<b>粗体</b>' }] });
  assert('带 HTML 的 MIME 类型', html.description.mimeTypes.join(','), 'text/html');
  assert('label 可以是 null', html.description.label, null);
  const link = new g.ClipData({ items: [{ uri: 'https://example.com/a?b=1' }] });
  assert('网址的 MIME 类型', link.description.mimeTypes.join(','), 'text/uri-list');
  assert('不给 label 是 null', link.description.label, null);
  const mixed = new g.ClipData({ items: [{ text: '一' }, { text: '二', htmlText: '<i>二</i>' }, { uri: 'https://example.com/' }] });
  assert('几项的 MIME 类型按出现的顺序、不重复', mixed.description.mimeTypes.join(','), 'text/plain,text/html,text/uri-list');
  // Web IDL: strings are converted; undefined members count as not given
  const converted = new g.ClipData({ label: 5, items: [{ text: 42, htmlText: undefined }] });
  assert('label 和 text 照 Web IDL 转成字符串', converted.description.label + '|' + converted.items[0].text, '5|42');

  assert('不带参数抛 TypeError', thrown(() => new g.ClipData()), 'TypeError');
  assert('不给 items 抛 TypeError', thrown(() => new g.ClipData({ label: 'x' })), 'TypeError');
  assert('items 不是数组抛 TypeError', thrown(() => new g.ClipData({ items: 'abc' })), 'TypeError');
  assert('items 是空数组抛 TypeError', thrown(() => new g.ClipData({ items: [] })), 'TypeError');
  assert('一项什么都没有抛 TypeError', thrown(() => new g.ClipData({ items: [{}] })), 'TypeError');
  assert('有 htmlText 没有 text 抛 TypeError', thrown(() => new g.ClipData({ items: [{ htmlText: '<b>x</b>' }] })), 'TypeError');
  assert('项不是对象抛 TypeError', thrown(() => new g.ClipData({ items: ['x'] })), 'TypeError');
  assert('写 ClipData 的字段抛 TypeError', thrown(() => { plain.items = []; }), 'TypeError');

  // ---- Not provided ----
  for (const k of ['newPlainText', 'newHtmlText', 'newRawUri', 'newIntent']) {
    assert('不提供 ClipData.' + k, k in g.ClipData, false);
  }
  assert('不提供 addItem', 'addItem' in plain, false);
  assert('不提供 hasPrimaryClip()', 'hasPrimaryClip' in cm, false);
  assert('不提供 clearPrimaryClip()', 'clearPrimaryClip' in cm, false);

  // ---- On the clipboard ----
  const before = cm.primaryClip;
  let changes = 0;
  const onChange = () => { changes++; };
  cm.addEventListener('primaryclipchange', onChange);
  try {
    const start = Date.now();
    cm.primaryClip = plain;
    const read = cm.primaryClip;
    assert('读回来是 ClipData', read instanceof g.ClipData, true);
    assert('每次读到的是新的 ClipData', read !== plain && cm.primaryClip !== read, true);
    assert('读回 label', read?.description.label, '订单号');
    assert('读回文字', read?.items.map((/** @type {any} */ i) => i.text).join(','), 'A-1024');
    assert('读回 MIME 类型', read?.description.mimeTypes.join(','), 'text/plain');
    const ts = read?.description.timestamp;
    assert('timestamp 是放上去的时刻（1970 年起的毫秒）',
           typeof ts === 'number' && ts >= start - 5000 && ts <= Date.now() + 5000, true);
    assert('isRemoteDevice 是 false', read?.description.isRemoteDevice, false);
    const v = /** @type {any} */ (globalThis).Build?.VERSION?.SDK_INT ?? 0;
    assert('isStyledText：12 起是布尔，11 上是 null', read?.description.isStyledText, v >= 31 ? false : null);
    const desc = cm.primaryClipDescription;
    assert('primaryClipDescription 不取内容就能读', desc instanceof g.ClipDescription, true);
    assert('primaryClipDescription 的 label', desc?.label, '订单号');
    assert('change 事件来了', await waitFor(() => changes >= 1, 2000), true);

    cm.primaryClip = html;
    const readHtml = cm.primaryClip;
    assert('读回 HTML 和它的纯文字', readHtml?.items[0].htmlText + '|' + readHtml?.items[0].text, '<b>粗体</b>|粗体');
    assert('读回 HTML 的 MIME 类型', readHtml?.description.mimeTypes.join(','), 'text/html');

    cm.primaryClip = mixed;
    const readMixed = cm.primaryClip;
    assert('几项按顺序读回', JSON.stringify(readMixed?.items.map((/** @type {any} */ i) => i.text ?? i.uri)),
           JSON.stringify(['一', '二', 'https://example.com/']));

    cm.primaryClip = new g.ClipData({ label: '验证码', items: [{ text: '123456' }], isSensitive: true });
    assert('标成敏感的读回 isSensitive', cm.primaryClipDescription?.isSensitive, true);

    // Writing something that is not a ClipData throws and leaves the clipboard as it was
    assert('写字符串抛 TypeError', thrown(() => { cm.primaryClip = '123'; }), 'TypeError');
    assert('写普通对象抛 TypeError', thrown(() => { cm.primaryClip = { items: [{ text: 'x' }] }; }), 'TypeError');
    assert('写错之后剪贴板不变', cm.primaryClip?.items[0].text, '123456');

    const beforeClear = changes;
    cm.primaryClip = null;
    assert('写 null 清空：primaryClip 是 null', cm.primaryClip, null);
    assert('清空之后 primaryClipDescription 是 null', cm.primaryClipDescription, null);
    assert('清空也发 change', await waitFor(() => changes > beforeClear, 2000), true);
    cm.primaryClip = plain;
    cm.primaryClip = undefined;
    assert('写 undefined 也是清空', cm.primaryClip, null);

    cm.removeEventListener('primaryclipchange', onChange);
    const afterRemove = changes;
    cm.primaryClip = plain;
    await sleep(500);
    assert('移除监听器之后不再收到', changes, afterRemove);
  } finally {
    cm.removeEventListener('primaryclipchange', onChange);
    cm.primaryClip = before;
  }
}
