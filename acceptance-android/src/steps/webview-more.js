// Web pages, more members (named after Electron): finding text in the page (findInPage,
// stopFindInPage, found-in-page), loadURL's options (extraHeaders, httpReferrer, postData,
// baseURLForDataURL), the rest of navigationHistory, the User-Agent, webPreferences.javascript,
// session.clearCache() and the process-wide WebView.webContentsDebuggingEnabled.
//
// Where Android differs from Electron, because the system cannot:
// - Finding ignores case: matchCase: true throws NotSupportedError
// - stopFindInPage can only clear the highlight: 'keepSelection' and 'activateSelection' throw
//   NotSupportedError
// - postData cannot go with extraHeaders or httpReferrer (the body is always sent as a form), nor
//   be a file: NotSupportedError
//
// Headers and bodies are checked against the local test server's /echo, which answers with the
// request it got.

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : String(err);
  }
}

/** How a Promise ended: 'ok' if fulfilled, the error's name if rejected
 * @param {Promise<unknown>} p */
const outcome = (p) => p.then(() => 'ok', (err) => (err instanceof Error ? err.name : String(err)));

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Waits until fn() is true, for at most ms milliseconds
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

/** A small page with its own title @param {string} title @param {string} [body] */
const pageURL = (title, body = '') =>
  'data:text/html;charset=utf-8,' + encodeURIComponent(
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + title + '</title><body style="font:17px sans-serif;padding:16px"><h3>' + title + '</h3>' + body);

const SERVER = 'http://127.0.0.1:47831';

/**
 * What /echo saw, read from the page it loaded
 * @param {WebContents} contents
 * @returns {Promise<{ method: string, headers: Record<string, string>, body: string }>}
 */
async function echoed(contents) {
  return JSON.parse(await contents.executeJavaScript('document.body.innerText'));
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepWebViewMore(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  console.log('--- 网页：查找、加载的选项、历史、User-Agent ---');
  /** @type {any} */
  let bad;

  // ===== While free =====
  const web = new WebView();
  const contents = web.webContents;
  const history = contents.navigationHistory;
  assert('网页：自由时 findInPage 抛 InvalidStateError', thrown(() => contents.findInPage('a')), 'InvalidStateError');
  assert('网页：自由时 length() 是 0', history.length(), 0);
  assert('网页：自由时 getActiveIndex() 是 null', history.getActiveIndex(), null);
  assert('网页：自由时 getAllEntries() 是空数组', history.getAllEntries().length, 0);
  assert('网页：自由时 goToIndex 抛 InvalidStateError', thrown(() => history.goToIndex(0)), 'InvalidStateError');
  const defaultAgent = contents.getUserAgent();
  assert('网页：默认的 User-Agent 是系统的', defaultAgent.includes('Android'), true);
  contents.setUserAgent('NacreTest/1.0');
  assert('网页：自由时也能设 User-Agent', contents.getUserAgent(), 'NacreTest/1.0');

  // ===== Attach =====
  const screen = new LinearLayout();
  screen.orientation = 'vertical';
  const insets = activity.windowInsets;
  screen.paddingTop = insets === null ? 60 : insets.systemBars.top + 8;
  web.layout.width = 'matchParent';
  web.layout.height = 360;
  screen.addView(web);
  activity.contentView = screen;
  await sleep(300);

  // ===== User-Agent =====
  await contents.loadURL(SERVER + '/echo');
  assert('网页：请求带着设的 User-Agent', (await echoed(contents)).headers['user-agent'], 'NacreTest/1.0');
  assert('网页：网页里读到设的 User-Agent', await contents.executeJavaScript('navigator.userAgent'), 'NacreTest/1.0');
  contents.setUserAgent('');
  assert('网页：设空串回到系统的', contents.getUserAgent(), defaultAgent);
  bad = contents;
  assert('网页：setUserAgent 没给参数抛 TypeError', thrown(() => bad.setUserAgent()), 'TypeError');

  // ===== loadURL's options =====
  await contents.loadURL(SERVER + '/echo', { extraHeaders: 'X-Nacre-Test: one\nX-Other: two' });
  let seen = await echoed(contents);
  assert('网页：extraHeaders 的第一个带上了', seen.headers['x-nacre-test'], 'one');
  assert('网页：extraHeaders 的第二个带上了', seen.headers['x-other'], 'two');
  assert('网页：没给 postData 是 GET', seen.method, 'GET');
  // The referrer goes through the page's default referrer policy (strict-origin-when-cross-origin)
  await contents.loadURL(SERVER + '/echo', { httpReferrer: SERVER + '/from' });
  assert('网页：同源的 httpReferrer 原样成了 Referer', (await echoed(contents)).headers.referer, SERVER + '/from');
  await contents.loadURL(SERVER + '/echo', { httpReferrer: 'http://example.com/from' });
  assert('网页：跨源的 httpReferrer 只发源', (await echoed(contents)).headers.referer, 'http://example.com/');
  await contents.loadURL(SERVER + '/echo', { httpReferrer: 'https://example.com/from' });
  assert('网页：从 https 去 http，不发 Referer', (await echoed(contents)).headers.referer, undefined);
  const encoder = new TextEncoder();
  await contents.loadURL(SERVER + '/echo', {
    postData: [{ type: 'rawData', bytes: encoder.encode('a=1&') }, { type: 'rawData', bytes: encoder.encode('b=2') }],
  });
  seen = await echoed(contents);
  assert('网页：给了 postData 是 POST', seen.method, 'POST');
  assert('网页：几段 postData 接起来发', seen.body, 'a=1&b=2');
  assert('网页：postData 按表单发', seen.headers['content-type'], 'application/x-www-form-urlencoded');
  const post = [{ type: /** @type {const} */ ('rawData'), bytes: encoder.encode('a=1') }];
  assert('网页：postData 和 extraHeaders 一起给，以 NotSupportedError 被拒',
         await outcome(contents.loadURL(SERVER + '/echo', { postData: post, extraHeaders: 'X-A: 1' })), 'NotSupportedError');
  assert('网页：postData 和 httpReferrer 一起给，以 NotSupportedError 被拒',
         await outcome(contents.loadURL(SERVER + '/echo', { postData: post, httpReferrer: 'https://example.com/' })), 'NotSupportedError');
  bad = [{ type: 'file', filePath: '/data/x' }];
  assert("网页：postData 是 'file'，以 NotSupportedError 被拒",
         await outcome(contents.loadURL(SERVER + '/echo', { postData: bad })), 'NotSupportedError');
  bad = [{ type: 'blob' }];
  assert('网页：postData 的 type 写错，以 TypeError 被拒',
         await outcome(contents.loadURL(SERVER + '/echo', { postData: bad })), 'TypeError');
  bad = [{ type: 'rawData', bytes: 'a=1' }];
  assert('网页：postData 的 bytes 不是二进制，以 TypeError 被拒',
         await outcome(contents.loadURL(SERVER + '/echo', { postData: bad })), 'TypeError');
  bad = 'a=1';
  assert('网页：postData 不是数组，以 TypeError 被拒',
         await outcome(contents.loadURL(SERVER + '/echo', { postData: bad })), 'TypeError');

  const base = SERVER + '/base/';
  await contents.loadURL(pageURL('基础地址'), { baseURLForDataURL: base });
  assert('网页：baseURLForDataURL 成了 document.baseURI', await contents.executeJavaScript('document.baseURI'), base);
  assert('网页：带 baseURLForDataURL 的 data: 地址照常显示', contents.getTitle(), '基础地址');
  assert('网页：带 baseURLForDataURL 时 getURL() 是它', contents.getURL(), base);
  assert('网页：baseURLForDataURL 不是完整的地址，以 TypeError 被拒',
         await outcome(contents.loadURL(pageURL('x'), { baseURLForDataURL: 'docs/' })), 'TypeError');
  await contents.loadURL(SERVER + '/echo', { baseURLForDataURL: base });
  assert('网页：不是 data: 地址时 baseURLForDataURL 不起作用', contents.getURL(), SERVER + '/echo');

  // ===== findInPage =====
  await contents.loadURL(pageURL('查找', '<p>apple banana Apple cherry apple</p>'));
  /** @type {FoundInPageEvent[]} */
  const found = [];
  contents.addEventListener('found-in-page', (e) => { found.push(e); });
  /** @param {number} id */
  const finalOf = async (id) => {
    await waitFor(() => found.some((e) => e.requestId === id && e.finalUpdate), 3000);
    return found.find((e) => e.requestId === id && e.finalUpdate);
  };
  const first = contents.findInPage('apple');
  assert('网页：findInPage 返回请求的编号', typeof first, 'number');
  let result = await finalOf(first);
  assert('网页：found-in-page 是 FoundInPageEvent', result instanceof FoundInPageEvent, true);
  assert('网页：不分大小写，找到 3 处', result === undefined ? '没来' : result.matches, 3);
  assert('网页：当前是第 1 处（从 1 数）', result === undefined ? '没来' : result.activeMatchOrdinal, 1);
  assert('网页：found-in-page 不可取消', result === undefined ? '没来' : result.cancelable, false);
  const next = contents.findInPage('apple', { findNext: true });
  assert('网页：每次请求的编号不一样', next !== first, true);
  result = await finalOf(next);
  assert('网页：findNext 到了第 2 处', result === undefined ? '没来' : result.activeMatchOrdinal, 2);
  result = await finalOf(contents.findInPage('apple', { findNext: true, forward: false }));
  assert('网页：forward: false 往回到第 1 处', result === undefined ? '没来' : result.activeMatchOrdinal, 1);
  result = await finalOf(contents.findInPage('durian'));
  assert('网页：找不到时 matches 是 0', result === undefined ? '没来' : result.matches, 0);
  assert('网页：找不到时 activeMatchOrdinal 是 0', result === undefined ? '没来' : result.activeMatchOrdinal, 0);
  assert('网页：matchCase: true 抛 NotSupportedError',
         thrown(() => contents.findInPage('apple', { matchCase: true })), 'NotSupportedError');
  assert('网页：找空串抛 TypeError', thrown(() => contents.findInPage('')), 'TypeError');
  bad = contents;
  assert('网页：findInPage 没给参数抛 TypeError', thrown(() => bad.findInPage()), 'TypeError');
  assert("网页：stopFindInPage('clearSelection') 不抛", thrown(() => contents.stopFindInPage('clearSelection')), '没抛');
  assert("网页：stopFindInPage('keepSelection') 抛 NotSupportedError",
         thrown(() => contents.stopFindInPage('keepSelection')), 'NotSupportedError');
  assert("网页：stopFindInPage('activateSelection') 抛 NotSupportedError",
         thrown(() => contents.stopFindInPage('activateSelection')), 'NotSupportedError');
  assert('网页：stopFindInPage 写错抛 TypeError', thrown(() => bad.stopFindInPage('clear')), 'TypeError');
  assert('网页：stopFindInPage 没给参数抛 TypeError', thrown(() => bad.stopFindInPage()), 'TypeError');

  // ===== navigationHistory =====
  const second = new WebView();
  screen.addView(second);
  const h = second.webContents.navigationHistory;
  const urls = [pageURL('一'), pageURL('二'), pageURL('三')];
  for (const url of urls) await second.webContents.loadURL(url);
  assert('网页：三页之后 length() 是 3', h.length(), 3);
  assert('网页：当前是第 2 项（从 0 数）', h.getActiveIndex(), 2);
  const entry = h.getEntryAtIndex(0);
  assert('网页：getEntryAtIndex(0) 是第一页', entry === null ? '没有' : entry.url + ' ' + entry.title, urls[0] + ' 一');
  assert('网页：getEntryAtIndex 出界是 null', h.getEntryAtIndex(3), null);
  assert('网页：getEntryAtIndex 负数是 null', h.getEntryAtIndex(-1), null);
  assert('网页：getAllEntries() 按顺序', h.getAllEntries().map((e) => e.title).join(','), '一,二,三');
  assert('网页：canGoToOffset(-2) 是 true', h.canGoToOffset(-2), true);
  assert('网页：canGoToOffset(-3) 是 false', h.canGoToOffset(-3), false);
  assert('网页：canGoToOffset(1) 是 false', h.canGoToOffset(1), false);
  h.goToOffset(-2);
  await waitFor(() => second.webContents.getTitle() === '一' && !second.webContents.isLoading(), 3000);
  assert('网页：goToOffset(-2) 回到第一页', second.webContents.getTitle(), '一');
  assert('网页：回去之后 getActiveIndex() 是 0', h.getActiveIndex(), 0);
  h.goToIndex(2);
  await waitFor(() => second.webContents.getTitle() === '三' && !second.webContents.isLoading(), 3000);
  assert('网页：goToIndex(2) 到第三页', second.webContents.getTitle(), '三');
  assert('网页：goToIndex 出界抛 RangeError', thrown(() => h.goToIndex(3)), 'RangeError');
  assert('网页：goToOffset 出界抛 RangeError', thrown(() => h.goToOffset(5)), 'RangeError');
  bad = 'x';
  assert('网页：goToIndex 不是数抛 TypeError', thrown(() => h.goToIndex(bad)), 'TypeError');
  h.clear();
  await waitFor(() => h.length() === 1, 2000);
  assert('网页：clear() 之后只剩当前这一页', h.length(), 1);
  assert('网页：clear() 之后留着的是当前页', h.getAllEntries().map((e) => e.title).join(','), '三');
  assert('网页：clear() 之后不能后退', h.canGoBack(), false);

  // ===== webPreferences.javascript =====
  const scripted = pageURL('原来的标题', '<script>document.title = "脚本改的"</script>');
  const noScript = new WebView({ webPreferences: { javascript: false } });
  screen.addView(noScript);
  await noScript.webContents.loadURL(scripted);
  assert('网页：javascript: false 时网页的脚本不跑', noScript.webContents.getTitle(), '原来的标题');
  await second.webContents.loadURL(scripted);
  assert('网页：默认网页的脚本照常跑', second.webContents.getTitle(), '脚本改的');

  // ===== session.clearCache() =====
  assert('网页：clearCache() 兑现成 undefined', await contents.session.clearCache(), undefined);
  assert('网页：默认分区也能 clearCache()', await outcome(session.defaultSession.clearCache()), 'ok');

  // ===== WebView.webContentsDebuggingEnabled =====
  assert('网页：webContentsDebuggingEnabled 默认是 false', WebView.webContentsDebuggingEnabled, false);
  WebView.webContentsDebuggingEnabled = true;
  assert('网页：webContentsDebuggingEnabled 写 true 读回', WebView.webContentsDebuggingEnabled, true);
  bad = 0;
  WebView.webContentsDebuggingEnabled = bad;
  assert('网页：webContentsDebuggingEnabled 照 Web IDL 转成布尔', WebView.webContentsDebuggingEnabled, false);

  activity.contentView = null;
}
