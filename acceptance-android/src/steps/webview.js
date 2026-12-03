// Web pages, first step: WebView and webContents.
//
// The shape follows this group on iOS (which follows Electron): WebView is the view, webContents is
// the page inside it.
// Where Android differs:
// - In JS, WebView extends View (not ViewGroup), and JS classes can extend it
// - There is no page while not attached to an activity: actions such as loading and running scripts
//   throw InvalidStateError on the spot
// - will-navigate carries hasGesture (the user tapped) and has no navigationType; the system does
//   not ask when the page goes back or forward by itself, but does ask when it reloads itself
// - did-navigate's httpResponseCode is only set when the server answered with 400 or above,
//   otherwise it is null (the system does not report successful status codes)
// - did-fail-load's errorCode is one of WebViewClient's ERROR_* constants
//
// Loads data: URLs, local pages under the project's assets/web/, and the local test server
// (127.0.0.1:47831).

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name + ': ' + err.message : String(err);
  }
}

/** How a Promise ended: 'ok' if fulfilled, the error's name if rejected
 * @param {Promise<unknown>} p */
const outcome = (p) => p.then(() => 'ok', (err) => (err instanceof Error ? err.name : String(err)));

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Same as outcome, waiting at most ms milliseconds, '超时' (timed out) after that
 * @param {Promise<unknown>} p
 * @param {number} ms
 */
const within = (p, ms) => Promise.race([outcome(p), sleep(ms).then(() => '超时')]);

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

/** @param {import("../main.js").StepContext} ctx */
export async function stepWebView(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  console.log('--- 网页 ---');

  // ===== What it is when created (free) =====
  const web = new WebView();
  const contents = web.webContents;
  assert('网页：WebView 是 View', web instanceof View, true);
  assert('网页：WebView 不是 ViewGroup（里面的东西由系统管）', web instanceof ViewGroup, false);
  assert('网页：webContents 是 WebContents', contents instanceof WebContents, true);
  assert('网页：读两次 webContents 是同一个对象', web.webContents === contents, true);
  assert('网页：WebContents 不能自己建',
         thrown(() => new /** @type {any} */ (WebContents)()),
         'TypeError: Illegal constructor: WebContents is created by the system, not by new');
  class MyWeb extends WebView {}
  const mine = new MyWeb();
  assert('网页：JS 的类可以继承 WebView', mine instanceof WebView && mine.webContents instanceof WebContents, true);

  assert('网页：自由时 getURL() 是空串', contents.getURL(), '');
  assert('网页：自由时 getTitle() 是空串', contents.getTitle(), '');
  assert('网页：自由时 isLoading() 是 false', contents.isLoading(), false);
  assert('网页：isDestroyed() 是 false', contents.isDestroyed(), false);
  assert('网页：isCrashed() 是 false', contents.isCrashed(), false);
  const history = contents.navigationHistory;
  assert('网页：读两次 navigationHistory 是同一个对象', contents.navigationHistory === history, true);
  assert('网页：自由时不能后退', history.canGoBack(), false);
  assert('网页：自由时不能前进', history.canGoForward(), false);

  const notAttached = (/** @type {string} */ what) =>
    "InvalidStateError: Failed to execute '" + what + "': the view is not attached to an activity";
  assert('网页：自由时 loadURL 当场抛', thrown(() => contents.loadURL(pageURL('x'))), notAttached('loadURL'));
  assert('网页：自由时 loadFile 当场抛', thrown(() => contents.loadFile('web/nav.html')), notAttached('loadFile'));
  assert('网页：自由时 executeJavaScript 当场抛', thrown(() => contents.executeJavaScript('1')), notAttached('executeJavaScript'));
  assert('网页：自由时 reload 当场抛', thrown(() => contents.reload()), notAttached('reload'));
  assert('网页：自由时 stop 当场抛', thrown(() => contents.stop()), notAttached('stop'));
  assert('网页：自由时 goBack 当场抛', thrown(() => history.goBack()), notAttached('goBack'));
  assert('网页：自由时 goForward 当场抛', thrown(() => history.goForward()), notAttached('goForward'));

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

  /** @type {Event[]} */
  const log = [];
  for (const type of ['will-navigate', 'did-start-loading', 'did-navigate', 'did-finish-load',
                      'did-fail-load', 'did-stop-loading', 'page-title-updated']) {
    contents.addEventListener(type, (e) => { log.push(e); });
  }
  const loads = () => log.map((e) => e.type)
    .filter((t) => t !== 'page-title-updated' && t !== 'will-navigate').join(',');
  const first = (/** @type {string} */ type) => log.find((e) => e.type === type);

  // ===== loadURL =====
  const urlA = pageURL('甲');
  const loading = contents.loadURL(urlA);
  assert('网页：loadURL 返回 Promise', loading instanceof Promise, true);
  assert('网页：加载完，兑现成 undefined', await loading, undefined);
  assert('网页：加载完 getTitle()', contents.getTitle(), '甲');
  assert('网页：加载完 getURL() 是那个地址', contents.getURL(), urlA);
  assert('网页：加载完 isLoading() 是 false', contents.isLoading(), false);
  assert('网页：四个加载事件按顺序各来一次', loads(), 'did-start-loading,did-navigate,did-finish-load,did-stop-loading');
  const navigated = /** @type {WebContentsDidNavigateEvent} */ (first('did-navigate'));
  assert('网页：did-navigate 是 WebContentsDidNavigateEvent', navigated instanceof WebContentsDidNavigateEvent, true);
  assert('网页：did-navigate 带着地址', navigated.url, urlA);
  assert('网页：data: 地址的 httpResponseCode 是 null', navigated.httpResponseCode, null);
  assert('网页：事件的 target 是 webContents', navigated.target === contents, true);
  assert('网页：别的事件不可取消', navigated.cancelable, false);
  await waitFor(() => log.some((e) => e.type === 'page-title-updated'), 1000);
  const titled = /** @type {WebContentsPageTitleUpdatedEvent | undefined} */ (first('page-title-updated'));
  assert('网页：page-title-updated 带着标题', titled === undefined ? '没来' : titled.title, '甲');

  // ===== Second page, back, forward, reload =====
  const urlB = pageURL('乙');
  await contents.loadURL(urlB);
  assert('网页：第二页加载完', contents.getTitle(), '乙');
  assert('网页：现在能后退', history.canGoBack(), true);
  assert('网页：还不能前进', history.canGoForward(), false);
  log.length = 0;
  history.goBack();
  await waitFor(() => contents.getTitle() === '甲' && !contents.isLoading(), 3000);
  assert('网页：后退之后回到第一页', contents.getTitle(), '甲');
  assert('网页：后退之后能前进', history.canGoForward(), true);
  assert('网页：后退到头了，不能再退', history.canGoBack(), false);
  assert('网页：不能后退时 goBack() 什么都不做', thrown(() => history.goBack()), '没抛');
  history.goForward();
  await waitFor(() => contents.getTitle() === '乙' && !contents.isLoading(), 3000);
  assert('网页：前进之后是第二页', contents.getTitle(), '乙');
  contents.reload();
  await waitFor(() => log.filter((e) => e.type === 'did-stop-loading').length >= 3, 3000);
  assert('网页：reload() 之后还是第二页', contents.getTitle(), '乙');
  assert('网页：loadURL、后退、前进、reload() 都不派发 will-navigate',
         log.some((e) => e.type === 'will-navigate'), false);

  // ===== Load failures =====
  assert('网页：地址没带协议，拒绝 TypeError', await outcome(contents.loadURL('example.com')), 'TypeError');
  assert('网页：空地址，拒绝 TypeError', await outcome(contents.loadURL('')), 'TypeError');

  log.length = 0;
  /** @type {any} */
  let failure = null;
  try {
    await contents.loadURL('https://nacre-does-not-exist.invalid/');
  } catch (err) {
    failure = err;
  }
  assert('网页：域名解析不了，拒绝成 DOMException NetworkError',
         failure instanceof DOMException ? failure.name : String(failure), 'NetworkError');
  const failed = /** @type {WebContentsDidFailLoadEvent | undefined} */ (first('did-fail-load'));
  assert('网页：同时来一次 did-fail-load', log.filter((e) => e.type === 'did-fail-load').length, 1);
  assert('网页：did-fail-load 是 WebContentsDidFailLoadEvent', failed instanceof WebContentsDidFailLoadEvent, true);
  assert('网页：域名解析不了的 errorCode 是 ERROR_HOST_LOOKUP（-2）', failed === undefined ? '没来' : failed.errorCode, -2);
  assert('网页：validatedURL 是失败的那个地址',
         failed === undefined ? '没来' : failed.validatedURL, 'https://nacre-does-not-exist.invalid/');
  assert('网页：isMainFrame 是 true', failed === undefined ? '没来' : failed.isMainFrame, true);
  assert('网页：errorDescription 是字符串', typeof (failed === undefined ? null : failed.errorDescription), 'string');
  assert('网页：拒绝的 cause 是 WebResourceError', failure && failure.cause ? failure.cause.name : '没有', 'WebResourceError');
  assert('网页：cause.code 和 did-fail-load 的 errorCode 是同一个数',
         failure && failure.cause && failed ? failure.cause.code === failed.errorCode : false, true);
  assert('网页：失败也来 did-stop-loading', log.some((e) => e.type === 'did-stop-loading'), true);
  assert('网页：失败不来 did-finish-load', log.some((e) => e.type === 'did-finish-load'), false);
  console.log('  网页：加载失败之后 getURL() = ' + contents.getURL());

  const firstLoad = contents.loadURL(pageURL('前一次'));
  const secondLoad = contents.loadURL(pageURL('后一次'));
  assert('网页：连着加载两次，前一次拒绝 AbortError', await outcome(firstLoad), 'AbortError');
  assert('网页：连着加载两次，后一次兑现', await outcome(secondLoad), 'ok');
  assert('网页：停在后一次那一页', contents.getTitle(), '后一次');

  const endless = contents.loadURL(SERVER + '/endless');
  await sleep(300);
  contents.stop();
  assert('网页：stop() 停掉的加载拒绝 AbortError', await outcome(endless), 'AbortError');

  log.length = 0;
  assert('网页：服务器回 404，加载本身算成功', await outcome(contents.loadURL(SERVER + '/status?code=404')), 'ok');
  const http404 = /** @type {WebContentsDidNavigateEvent | undefined} */ (first('did-navigate'));
  assert('网页：404 的状态码在 did-navigate 上', http404 === undefined ? '没来' : http404.httpResponseCode, 404);
  log.length = 0;
  await contents.loadURL(SERVER + '/ping');
  const http200 = /** @type {WebContentsDidNavigateEvent | undefined} */ (first('did-navigate'));
  assert('网页：200 的状态码系统不告诉，是 null', http200 === undefined ? '没来' : http200.httpResponseCode, null);

  // ===== loadFile: a local page under the project's assets/ =====
  log.length = 0;
  const fileLoading = contents.loadFile('web/nav.html');
  assert('网页：loadFile 返回 Promise，兑现 undefined', await fileLoading, undefined);
  assert('网页：相对路径相对项目的 assets/', contents.getURL(), 'file:///android_asset/app/web/nav.html');
  const local = /** @type {WebContentsDidNavigateEvent | undefined} */ (first('did-navigate'));
  assert('网页：本地网页的 httpResponseCode 是 null', local === undefined ? '没来' : local.httpResponseCode, null);
  assert('网页：子目录里的脚本执行了', contents.getTitle(), 'nav ran');
  assert('网页：旁边的样式表生效了',
         await contents.executeJavaScript('getComputedStyle(document.body).color'), 'rgb(1, 2, 3)');
  await sleep(200);
  assert('网页：上一级目录里的图片加载出来了',
         await contents.executeJavaScript('document.getElementById("img").naturalWidth > 0'), true);
  await contents.loadFile('web/nav.html', { query: { a: '1' }, hash: 'section' });
  assert('网页：loadFile 带 query 和 hash', contents.getURL(), 'file:///android_asset/app/web/nav.html?a=1#section');
  await contents.loadFile('web/nav.html', { search: 'b=2', query: { a: '1' } });
  assert('网页：search 和 query 都给时 search 优先', contents.getURL(), 'file:///android_asset/app/web/nav.html?b=2');
  assert('网页：没有这个本地文件，拒绝', await outcome(contents.loadFile('web/none.html')), 'NetworkError');

  const fs = application.fileSystem;
  const own = fs.files + '/acceptance-page.html';
  await fs.writeText(own, '<!doctype html><title>own</title><body>own</body>');
  await contents.loadFile(own);
  assert('网页：绝对路径原样用（App 自己写的文件）', contents.getTitle(), 'own');
  assert('网页：绝对路径的地址', contents.getURL(), 'file://' + own);
  await fs.remove(own);

  // ===== Changing only the part after #: a jump within the same page, no reload =====
  // The system does not report the start of this navigation; without handling it the Promise would
  // hang until the next load displaced it. As in Electron, the four load events are not dispatched
  // either
  await contents.loadFile('web/nav.html');
  const plainURL = contents.getURL();
  await contents.executeJavaScript('window.kept = 7; 0');
  log.length = 0;
  assert('网页：只改 #，loadURL 兑现', await within(contents.loadURL(plainURL + '#part'), 3000), 'ok');
  assert('网页：只改 #，getURL() 带着新的 #', contents.getURL(), plainURL + '#part');
  assert('网页：只改 #，网页没有重新加载', await contents.executeJavaScript('window.kept'), 7);
  assert('网页：只改 #，网页里的 location.hash 变了', await contents.executeJavaScript('location.hash'), '#part');
  assert('网页：只改 #，不派发加载的事件', loads(), '');
  assert('网页：只改 #，兑现之后 isLoading() 是 false', contents.isLoading(), false);
  assert('网页：再换一个 #，也兑现', await within(contents.loadURL(plainURL + '#other'), 3000), 'ok');
  assert('网页：loadFile 只改 hash，也兑现', await within(contents.loadFile('web/nav.html', { hash: 'part' }), 3000), 'ok');
  assert('网页：几次只改 # 之后，网页还是原来那一张', await contents.executeJavaScript('window.kept'), 7);
  assert('网页：几次只改 # 都不派发加载的事件', loads(), '');

  // ===== will-navigate =====
  await contents.loadFile('web/nav.html');
  log.length = 0;
  /** @type {WebContentsWillNavigateEvent[]} */
  const asked = [];
  let block = true;
  /** @param {Event} e */
  const guard = (e) => {
    asked.push(/** @type {WebContentsWillNavigateEvent} */ (e));
    if (block) e.preventDefault();
  };
  contents.addEventListener('will-navigate', guard);

  await contents.executeJavaScript('location.href = "next.html"; 0');
  await sleep(500);
  assert('网页：脚本改 location，派发一次 will-navigate', asked.length, 1);
  const will = asked[0];
  assert('网页：will-navigate 是 WebContentsWillNavigateEvent', will instanceof WebContentsWillNavigateEvent, true);
  assert('网页：will-navigate 带着要去的地址', will ? will.url : '没来', 'file:///android_asset/app/web/next.html');
  assert('网页：isMainFrame 是 true', will ? will.isMainFrame : '没来', true);
  assert('网页：脚本跳转的 hasGesture 是 false', will ? will.hasGesture : '没来', false);
  assert('网页：will-navigate 可以取消', will ? will.cancelable : '没来', true);
  assert('网页：拦住之后 defaultPrevented 是 true', will ? will.defaultPrevented : '没来', true);
  assert('网页：will-navigate 的 target 是 webContents', will ? will.target === contents : '没来', true);
  assert('网页：拦住之后一个加载事件都没有', loads(), '');
  assert('网页：拦住之后网页留在原地', contents.getTitle(), 'nav ran');
  assert('网页：拦住之后 isLoading() 是 false', contents.isLoading(), false);

  const askedFor = async (/** @type {string} */ code) => {
    asked.length = 0;
    log.length = 0;
    await contents.executeJavaScript(code);
    await sleep(500);
    return asked.map((e) => e.url).join(' | ');
  };
  assert('网页：点链接，问一次，地址是链接的地址',
         await askedFor('document.getElementById("next").click(); 0'), 'file:///android_asset/app/web/next.html');
  assert('网页：提交表单（GET），问一次，地址带着表单的值',
         await askedFor('document.getElementById("form").submit(); 0'), 'file:///android_asset/app/web/next.html?q=hi');
  assert('网页：tel: 链接，地址原样给', await askedFor('document.getElementById("tel").click(); 0'), 'tel:10086');
  assert('网页：tel: 链接拦住了，没有加载失败', log.some((e) => e.type === 'did-fail-load'), false);
  assert('网页：自定义协议的链接，地址原样给',
         await askedFor('document.getElementById("custom").click(); 0'), 'nacre-test://open?x=1');
  assert('网页：只改 #，不问', await askedFor('document.getElementById("hash").click(); 0'), '');
  assert('网页：只改 #，地址确实变了', contents.getURL(), 'file:///android_asset/app/web/nav.html#section');
  assert('网页：<iframe> 里的跳转，不问',
         await askedFor('document.getElementById("frame").contentWindow.location.href = "next.html"; 0'), '');
  assert('网页：网页自己 location.reload()，也来问，地址是现在的地址',
         await askedFor('location.reload(); 0'), 'file:///android_asset/app/web/nav.html#section');
  await waitFor(() => !contents.isLoading(), 3000);

  // Not blocked: the navigation happens as usual
  block = false;
  asked.length = 0;
  log.length = 0;
  await contents.executeJavaScript('location.href = "next.html"; 0');
  await waitFor(() => contents.getTitle() === 'next' && !contents.isLoading(), 3000);
  assert('网页：不拦，照样问一次', asked.length, 1);
  assert('网页：不拦，defaultPrevented 是 false', asked.length > 0 ? asked[0].defaultPrevented : '没来', false);
  assert('网页：不拦，跳转照常发生', contents.getTitle(), 'next');
  assert('网页：网页自己 history.back()，系统不来问', await askedFor('history.back(); 0'), '');
  await waitFor(() => contents.getTitle() === 'nav ran' && !contents.isLoading(), 3000);
  assert('网页：history.back() 回到了上一页', contents.getTitle(), 'nav ran');

  // A listener throws: the navigation happens as usual
  contents.removeEventListener('will-navigate', guard);
  const throwing = () => { throw new Error('监听器故意抛的'); };
  contents.addEventListener('will-navigate', throwing);
  await contents.executeJavaScript('location.href = "next.html"; 0');
  await waitFor(() => contents.getTitle() === 'next' && !contents.isLoading(), 3000);
  assert('网页：监听器抛了，跳转照常发生', contents.getTitle(), 'next');
  contents.removeEventListener('will-navigate', throwing);

  // Block it and call loadURL yourself: loadURL does not come back around to ask again
  await contents.loadFile('web/nav.html');
  asked.length = 0;
  const redirect = (/** @type {Event} */ e) => {
    asked.push(/** @type {WebContentsWillNavigateEvent} */ (e));
    e.preventDefault();
    contents.loadURL(pageURL('自己加载的'));
  };
  contents.addEventListener('will-navigate', redirect);
  await contents.executeJavaScript('location.href = "next.html"; 0');
  await waitFor(() => contents.getTitle() === '自己加载的' && !contents.isLoading(), 3000);
  contents.removeEventListener('will-navigate', redirect);
  // Wait for the page to come to a full stop: if another load event came while a later script runs,
  // the pending result would be rejected as "the page changed"
  await sleep(300);
  assert('网页：拦住再自己 loadURL，只问了一次', asked.length, 1);
  assert('网页：拦住再自己 loadURL，到了自己加载的那一页', contents.getTitle(), '自己加载的');

  // Calling loadFile right after the page's own navigation was allowed, before the system says
  // loading has started: what is awaited is this load finishing. The system's "loading started"
  // comes over a hundred milliseconds late; otherwise the start and finish of the original
  // navigation were taken for this one, loadFile fulfilled early, the scripts after it landed on
  // the old page that was about to be replaced, the system never called back, and the acceptance
  // run hung
  await contents.loadFile('web/nav.html');
  await sleep(300);
  await contents.executeJavaScript('location.href = "next.html"; 0');
  await contents.loadFile('web/nav.html');
  assert('网页：跳转刚放行就 loadFile，等到的是 loadFile 的那一页', contents.getURL(),
         'file:///android_asset/app/web/nav.html');
  await sleep(500);
  await waitFor(() => !contents.isLoading(), 3000);

  // ===== executeJavaScript =====
  const run = async (/** @type {string} */ code) => {
    try {
      return await contents.executeJavaScript(code);
    } catch (err) {
      return 'REJECTED ' + (err instanceof Error ? err.name + ': ' + err.message : String(err));
    }
  };
  assert('网页：执行脚本，数', await run('6 * 7'), 42);
  assert('网页：执行脚本，字符串', await run('"a" + "b"'), 'ab');
  assert('网页：执行脚本，布尔', await run('1 < 2'), true);
  assert('网页：执行脚本，null', await run('null'), null);
  assert('网页：执行脚本，undefined', await run('undefined'), undefined);
  assert('网页：执行脚本，数组', JSON.stringify(await run('[1, "a", null]')), '[1,"a",null]');
  assert('网页：执行脚本，对象（undefined 的成员没有了）',
         JSON.stringify(await run('({ a: 1, b: undefined, c: "x" })')), '{"a":1,"c":"x"}');
  assert('网页：执行脚本，对象的成员顺序和网页里一样',
         Object.keys(await run('({ z: 1, a: 2, m: 3 })')).join(','), 'z,a,m');
  assert('网页：执行脚本，Map 带回来是空对象', JSON.stringify(await run('new Map([[1, 2]])')), '{}');
  assert('网页：执行脚本，日期变成字符串', await run('new Date(0)'), '1970-01-01T00:00:00.000Z');
  assert('网页：执行脚本，NaN 变成 null', await run('NaN'), null);
  assert('网页：执行脚本，结果是 Promise 就等它', await run('Promise.resolve(42)'), 42);
  assert('网页：执行脚本，结尾带分号也算表达式', await run('Promise.resolve(43);'), 43);
  assert('网页：执行脚本，过一会儿才兑现的 Promise',
         await run('new Promise((r) => setTimeout(() => r("late"), 300))'), 'late');
  assert('网页：执行脚本，表达式里可以写 await', await run('await Promise.resolve(5)'), 5);
  assert('网页：执行脚本，结尾有行注释', await run('1 + 2 // 注释'), 3);
  assert('网页：执行脚本，被拒绝的 Promise，这边也拒绝',
         await run('Promise.reject(new Error("no"))'), 'REJECTED Error: Error: no');
  assert('网页：执行脚本，多条语句取最后的值', await run('var a = 1; a + 1'), 2);
  assert('网页：执行脚本，函数声明进了网页的全局',
         (await run('function declared() { return 9; }')) === undefined && await run('declared()'), 9);
  assert('网页：执行脚本，网页里抛了就拒绝，带着原文', await run('throw new Error("boom")'), 'REJECTED Error: Error: boom');
  assert('网页：执行脚本，语法错也拒绝',
         String(await run('this is not (javascript')).startsWith('REJECTED Error: SyntaxError'), true);
  assert('网页：执行脚本，结果是函数，带不回来',
         String(await run('(function () {})')).startsWith('REJECTED TypeError: executeJavaScript'), true);
  assert('网页：执行脚本，结果是 DOM 节点，带不回来',
         String(await run('document.body')).startsWith('REJECTED TypeError: executeJavaScript'), true);
  assert('网页：执行脚本，多条语句的结果是 Promise，不等，带不回来',
         String(await run('var p = Promise.resolve(1); p')).startsWith('REJECTED TypeError: executeJavaScript'), true);
  assert('网页：执行脚本，改了网页', await run('document.title = "改过"; 5'), 5);
  await waitFor(() => contents.getTitle() === '改过', 1000);
  assert('网页：执行脚本，网页确实被改了', contents.getTitle(), '改过');
  const pending = contents.executeJavaScript('new Promise(() => {})');
  await sleep(100);
  await contents.loadURL(pageURL('换了'));
  assert('网页：等着的 Promise 网页换了，拒绝 AbortError', await outcome(pending), 'AbortError');

  // ===== console-message =====
  /** @type {WebContentsConsoleMessageEvent[]} */
  const messages = [];
  const onMessage = (/** @type {Event} */ e) => { messages.push(/** @type {WebContentsConsoleMessageEvent} */ (e)); };
  contents.addEventListener('console-message', onMessage);
  await contents.executeJavaScript('console.log("你好", 1); console.warn("w"); console.error("e"); console.debug("d"); 0');
  await waitFor(() => messages.length >= 4, 2000);
  // The system reports console.debug as an ordinary log (measured), so it is 'info'
  assert('网页：console 的四个级别',
         messages.map((m) => m.level + ':' + m.message).join(' | '), 'info:你好 1 | warning:w | error:e | info:d');
  const message = messages[0];
  assert('网页：console-message 是 WebContentsConsoleMessageEvent',
         message instanceof WebContentsConsoleMessageEvent, true);
  assert('网页：lineNumber 是数', typeof (message ? message.lineNumber : null), 'number');
  assert('网页：sourceId 是字符串', typeof (message ? message.sourceId : null), 'string');
  messages.length = 0;
  await contents.executeJavaScript('setTimeout(() => { throw new Error("没接住"); }); 0');
  await waitFor(() => messages.length >= 1, 2000);
  assert('网页：网页里没接住的异常，level 是 error',
         messages.length > 0 ? messages[0].level + ':' + messages[0].message.includes('没接住') : '没来', 'error:true');
  contents.removeEventListener('console-message', onMessage);

  // ===== close() =====
  let destroyed = 0;
  contents.addEventListener('destroyed', () => { destroyed++; });
  // close() while a multi-statement script has not returned yet: the system never calls back, so
  // without handling it the Promise would never settle
  const unfinished = contents.executeJavaScript('var a = 1; a + 1');
  contents.close();
  assert('网页：多条语句的脚本还没回来就 close()，拒绝成 AbortError', await within(unfinished, 3000), 'AbortError');
  await sleep(100);
  assert('网页：close() 之后 isDestroyed() 是 true', contents.isDestroyed(), true);
  assert('网页：close() 派发一次 destroyed', destroyed, 1);
  const gone = (/** @type {string} */ what) =>
    "InvalidStateError: Failed to execute '" + what + "' on 'WebContents': the web contents is destroyed";
  assert('网页：销毁之后 loadURL 当场抛', thrown(() => contents.loadURL(pageURL('x'))), gone('loadURL'));
  assert('网页：销毁之后 getURL 当场抛', thrown(() => contents.getURL()), gone('getURL'));
  assert('网页：销毁之后 goBack 当场抛', thrown(() => history.goBack()), gone('goBack'));
  assert('网页：再 close() 一次什么都不做', thrown(() => contents.close()), '没抛');
  await sleep(100);
  assert('网页：再 close() 不再派发 destroyed', destroyed, 1);
  assert('网页：WebView 本身还在视图树里', web.parent === screen, true);

  activity.contentView = null;
}
