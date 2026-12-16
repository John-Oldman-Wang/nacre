// WebView new-window events: <a target="_blank"> and window.open() dispatch 'new-window' on
// WebContents without navigating the current WebView or opening a window automatically.

/** @param {import("../main.js").StepContext} ctx */
export async function stepWebNewWindow(ctx) {
  const { assert } = ctx;
  console.log('--- WebView：new-window 事件 ---');

  // Constructible event class
  assert('WebContentsNewWindowEvent 存在', typeof WebContentsNewWindowEvent, 'function');
  const constructed = new WebContentsNewWindowEvent('new-window', {
    url: 'https://example.com/custom',
    isMainFrame: true,
    navigationType: 'linkActivated',
  });
  assert('WebContentsNewWindowEvent 是 Event', constructed instanceof Event, true);
  assert('WebContentsNewWindowEvent.url', constructed.url, 'https://example.com/custom');
  assert('WebContentsNewWindowEvent.isMainFrame', constructed.isMainFrame, true);
  assert('WebContentsNewWindowEvent.navigationType', constructed.navigationType, 'linkActivated');

  const host = ctx.section('WebView：new-window', 40);
  const web = new WebView();
  web.frame = new CGRect(0, 0, 120, 40);
  web.isHidden = true;
  host.addSubview(web);

  const contents = web.webContents;
  const startUrl = 'data:text/html;charset=utf-8,' + encodeURIComponent(
    '<!doctype html><title>opener</title>' +
    '<a id="lnk" target="_blank" href="https://example.com/from-link">open</a>',
  );
  await contents.loadURL(startUrl);

  /** @type {WebContentsNewWindowEvent[]} */
  const events = [];
  /** @param {WebContentsNewWindowEvent} e */
  const onNewWindow = (e) => { events.push(e); };
  contents.addEventListener('new-window', onNewWindow);

  // 1. window.open(url, frameName)
  await contents.executeJavaScript("window.open('https://example.com/from-js', 'childTab'); void 0;");
  await new Promise((r) => setTimeout(r, 150));
  assert('window.open：收到一次 new-window', events.length, 1);
  if (events.length >= 1) {
    const e = events[0];
    assert('new-window：是 WebContentsNewWindowEvent', e instanceof WebContentsNewWindowEvent, true);
    assert('new-window：不可取消', e.cancelable, false);
    assert('new-window：拿到 url', e.url, 'https://example.com/from-js');
    assert('new-window：来自主文档 isMainFrame = true', e.isMainFrame, true);
    assert('new-window：navigationType 是字符串', typeof e.navigationType, 'string');
  }
  assert('window.open：当前网页没跳转走', contents.getURL(), startUrl);

  // 2. Second window.open call (to '_blank')
  await contents.executeJavaScript("window.open('https://example.com/from-link', '_blank'); void 0;");
  await new Promise((r) => setTimeout(r, 150));
  assert('window.open(_blank)：收到第二次 new-window', events.length, 2);
  if (events.length >= 2) {
    assert('window.open(_blank)：拿到链接地址', events[1].url, 'https://example.com/from-link');
    assert('window.open(_blank)：来自主文档 isMainFrame = true', events[1].isMainFrame, true);
  }
  assert('window.open(_blank)：当前网页没跳转走', contents.getURL(), startUrl);

  // 3. removeEventListener stops notifications
  contents.removeEventListener('new-window', onNewWindow);
  await contents.executeJavaScript("window.open('https://example.com/after-remove', '_blank'); void 0;");
  await new Promise((r) => setTimeout(r, 100));
  assert('摘掉监听器后不再收到 new-window', events.length, 2);

  contents.close();
  web.removeFromSuperview();
}
