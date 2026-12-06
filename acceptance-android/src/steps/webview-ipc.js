// Web pages, second step: preload scripts and messaging.
//
// The shape follows iOS (which follows Electron): new WebView({ webPreferences: { preload } }),
// with ipcRenderer and contextBridge in the preload script; on the App side webContents.send() and
// webContents.ipc.handle(), and the events ipc-message and preload-error.
// The cases are adapted from the iOS ones:
// - The preload script's relative path is resolved from the project's assets/ (web/preload.js)
// - The channel in the page is window.__nacreIPC injected by the system (on iOS it is
//   window.webkit.messageHandlers.nacreIPC)
// - When not attached to an activity, send() throws InvalidStateError on the spot (Android's
//   general rule: actions need to be attached)

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name + ': ' + err.message : String(err);
  }
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** How a Promise ended: the value itself if fulfilled, "REJECTED name: message" if rejected
 * @param {Promise<any>} p */
const settled = (p) => p.then((value) => value, (err) => 'REJECTED ' + err.name + ': ' + err.message);

/** @param {string} title */
const pageURL = (title) =>
  'data:text/html;charset=utf-8,' + encodeURIComponent('<!doctype html><title>' + title + '</title><body>' + title);

/** @param {import("../main.js").StepContext} ctx */
export async function stepWebViewIPC(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  const fs = application.fileSystem;
  console.log('--- 网页：预加载脚本和收发消息 ---');

  // ===== Options =====
  /** @type {any} */
  const Loose = WebView;
  assert('网页通道：new WebView(null) 等于不传', thrown(() => new Loose(null)), '没抛');
  assert('网页通道：webPreferences 传 null 等于不传', thrown(() => new Loose({ webPreferences: null })), '没抛');
  assert('网页通道：preload: undefined 视为没带', thrown(() => new WebView({ webPreferences: { preload: undefined } })), '没抛');
  assert('网页通道：preload 是空串，当场抛',
         thrown(() => new WebView({ webPreferences: { preload: '' } })), 'TypeError: preload: the path is empty');
  assert('网页通道：preload 读不到，当场抛',
         thrown(() => new WebView({ webPreferences: { preload: 'web/no-such.js' } })),
         'TypeError: preload: cannot read web/no-such.js as UTF-8 text');
  const preDir = fs.files + '/acceptance-preload';
  if (await fs.exists(preDir)) await fs.remove(preDir);
  await fs.makeDirectory(preDir);
  await fs.writeText(preDir + '/broken.js', 'this is not (javascript');
  await fs.writeText(preDir + '/throws.js', 'window.beforeThrow = 1; throw new Error("预加载脚本故意抛的");');
  assert('网页通道：preload 有语法错，当场抛 SyntaxError，带着路径',
         thrown(() => new WebView({ webPreferences: { preload: preDir + '/broken.js' } })).startsWith(
           'SyntaxError: preload ' + preDir + '/broken.js: '), true);
  const free = new WebView({ webPreferences: { preload: 'web/preload.js' } });
  assert('网页通道：没挂上时 send() 当场抛',
         thrown(() => free.webContents.send('x', 1)),
         "InvalidStateError: Failed to execute 'send': the view is not attached to an activity");

  // ===== Attach =====
  const screen = new LinearLayout();
  screen.orientation = 'vertical';
  const insets = activity.windowInsets;
  screen.paddingTop = insets === null ? 60 : insets.systemBars.top + 8;
  const bridge = new WebView({ webPreferences: { preload: 'web/preload.js' } });
  const bridged = bridge.webContents;
  bridge.layout.width = 'matchParent';
  bridge.layout.height = 200;
  const plain = new WebView();
  plain.layout.width = 'matchParent';
  plain.layout.height = 100;
  const faulty = new WebView({ webPreferences: { preload: preDir + '/throws.js' } });
  faulty.layout.width = 'matchParent';
  faulty.layout.height = 100;
  screen.addView(bridge);
  screen.addView(plain);
  screen.addView(faulty);
  activity.contentView = screen;
  await sleep(300);

  /** @param {string} code */
  const run = (code) => settled(bridged.executeJavaScript(code));
  await bridged.loadFile('web/bridge.html');
  await sleep(200);

  // ===== Preload script =====
  assert('网页通道：预加载脚本暴露的对象在网页里', await run('typeof window.app'), 'object');
  assert('网页通道：预加载脚本暴露的值', await run('window.app.version'), '1.0');
  assert('网页通道：预加载脚本在网页自己的脚本之前执行', await run('window.earlyApp'), 'object');
  assert('网页通道：预加载脚本执行时还没有 <body>', await run('window.preloadSawBody'), false);
  assert('网页通道：ipcRenderer、contextBridge 不是网页里的全局',
         await run('window.earlyRenderer + "," + typeof contextBridge'), 'undefined,undefined');
  assert('网页通道：预加载脚本不进 <iframe>', await run('window.frameApp'), 'undefined');
  assert('网页通道：已经暴露的名字改不掉', await run('try { window.app = 1; } catch (e) {} typeof window.app'), 'object');

  // ===== Page → App: one way =====
  /** @type {WebContentsIpcMessageEvent[]} */
  let messages = [];
  bridged.addEventListener('ipc-message', (e) => { messages.push(/** @type {WebContentsIpcMessageEvent} */ (e)); });
  await run('window.app.say("hi")');
  for (let i = 0; i < 20 && messages.length === 0; i++) await sleep(50);
  assert('网页通道：ipcRenderer.send，App 收到一次 ipc-message', messages.length, 1);
  const message = messages[0];
  assert('网页通道：ipc-message 带着频道名', message ? message.channel : '没来', 'say');
  assert('网页通道：ipc-message 是 WebContentsIpcMessageEvent', message instanceof WebContentsIpcMessageEvent, true);
  assert('网页通道：ipc-message 带着参数', message ? JSON.stringify(message.args) : '没来', '["hi",{"at":1}]');
  assert('网页通道：ipc-message 的 target 是 webContents', message ? message.target === bridged : '没来', true);
  assert('网页通道：<iframe> 里够得着通道', await run('window.frameChannel'), 'reachable');
  await sleep(200);
  assert('网页通道：但 <iframe> 里塞进来的消息不收', messages.some((m) => m.channel === 'from-frame'), false);
  assert('网页通道：ipcRenderer.send 带了函数，网页里当场抛',
         await run('(() => { try { window.app.sayFunction(); return "没抛"; } catch (e) { return e.name; } })()'), 'TypeError');

  // ===== App → page =====
  bridged.send('to-page', 1, { x: [2] });
  bridged.send('only-once', 'a');
  bridged.send('only-once', 'b');
  bridged.send('nobody-listens', 0);
  await sleep(300);
  assert('网页通道：send 之后网页的 ipcRenderer.on 收到了，once 只收一次',
         await run('JSON.stringify(window.received)'), '[[1,{"x":[2]}],["once","a"]]');
  assert('网页通道：send 带了函数，当场抛',
         thrown(() => bridged.send('to-page', () => 1)),
           'DataCloneError: send: argument 1: function cannot be sent; only null, strings, finite numbers, ' +
           'booleans, arrays and plain objects of those');
  // A Date throws on the spot rather than silently turning into a string via JSON (one check shared
  // by all five entry points)
  assert('contents.send 带了 Date：当场抛',
         thrown(() => bridged.send('to-page', 1, new Date(0))),
         'DataCloneError: send: argument 2: only plain objects can be sent, got Date');
  await run('window.app.mute()');
  bridged.send('to-page', 9, 9);
  await sleep(300);
  assert('网页通道：removeAllListeners 之后不再收到', await run('window.received.length'), 2);

  // ===== Request-response =====
  const ipc = bridged.ipc;
  assert('网页通道：读两次 ipc 是同一个对象', bridged.ipc === ipc, true);
  let senderWasContents = false;
  ipc.handle('ask', async (event, question) => {
    senderWasContents = event.sender === bridged;
    if (question === 'boom') throw new Error('故意的');
    if (question === 'nothing') return undefined;
    await sleep(50);
    return { answer: question + '!', list: [1, 2] };
  });
  assert('网页通道：ipcRenderer.invoke 拿到处理函数的返回值',
         JSON.stringify(await run('window.app.ask("q")')), '{"answer":"q!","list":[1,2]}');
  assert('网页通道：处理函数拿到的 event.sender 是这张网页', senderWasContents, true);
  assert('网页通道：处理函数没有返回值，网页那边是 undefined',
         await run('window.app.ask("nothing").then((v) => typeof v)'), 'undefined');
  assert('网页通道：处理函数抛了，网页那边被拒绝，说明里带着原因',
         await run('window.app.ask("boom").catch((e) => e.message)'), "Error invoking remote method 'ask': Error: 故意的");
  assert('网页通道：没登记处理函数，网页那边被拒绝',
         await run('window.app.askNobody().catch((e) => e.message)'),
         "Error invoking remote method 'nobody': Error: No handler registered for 'nobody'");
  assert('网页通道：同一个频道登记两次，抛',
         thrown(() => ipc.handle('ask', () => 1)), "Error: Attempted to register a second handler for 'ask'");
  ipc.removeHandler('ask');
  assert('网页通道：removeHandler 之后又变成没登记',
         await run('window.app.ask("q").catch((e) => e.message)'),
         "Error invoking remote method 'ask': Error: No handler registered for 'ask'");
  assert('网页通道：处理函数不是函数，抛',
         thrown(() => ipc.handle('x', /** @type {any} */ (5))).split(':')[0], 'TypeError');

  // ===== Switching to another page =====
  await bridged.loadURL(pageURL('换了'));
  await sleep(200);
  assert('网页通道：换了网页，预加载脚本又执行了一遍',
         await run('window.app.version + "," + window.received.length'), '1.0,0');

  // ===== A page that forbids all scripts =====
  await bridged.loadFile('web/bridge-csp.html');
  await sleep(200);
  assert('网页通道：禁止脚本的网页，网页自己的脚本没执行', await run('typeof window.earlyApp'), 'undefined');
  assert('网页通道：禁止脚本的网页，executeJavaScript 照常', await run('1 + 1'), 2);
  assert('网页通道：禁止脚本的网页，Promise 照常等', await run('Promise.resolve(7)'), 7);
  assert('网页通道：禁止脚本的网页，预加载脚本照常执行', await run('window.app.version'), '1.0');
  messages = [];
  await run('window.app.say("csp")');
  for (let i = 0; i < 20 && messages.length === 0; i++) await sleep(50);
  assert('网页通道：禁止脚本的网页，消息照常', messages.length > 0 ? JSON.stringify(messages[0].args) : '没来', '["csp",{"at":1}]');

  // ===== The preload script throws while running =====
  /** @type {WebContentsPreloadErrorEvent[]} */
  const preloadErrors = [];
  faulty.webContents.addEventListener('preload-error', (e) => {
    preloadErrors.push(/** @type {WebContentsPreloadErrorEvent} */ (e));
  });
  await faulty.webContents.loadURL(pageURL('会抛'));
  for (let i = 0; i < 20 && preloadErrors.length === 0; i++) await sleep(50);
  assert('网页通道：预加载脚本执行时抛了，派发一次 preload-error', preloadErrors.length, 1);
  const preloadError = preloadErrors[0];
  assert('网页通道：preload-error 是 WebContentsPreloadErrorEvent', preloadError instanceof WebContentsPreloadErrorEvent, true);
  assert('网页通道：preload-error 带着路径', preloadError ? preloadError.preloadPath : '没来', preDir + '/throws.js');
  assert('网页通道：preload-error 带着错误',
         preloadError ? preloadError.error instanceof Error && preloadError.error.message.includes('预加载脚本故意抛的') : '没来',
         true);
  assert('网页通道：WebContentsPreloadErrorEvent 不给 init 抛 TypeError',
         thrown(() => new /** @type {any} */ (WebContentsPreloadErrorEvent)('preload-error')).startsWith('TypeError'), true);
  assert('网页通道：WebContentsPreloadErrorEvent 缺少 error 抛 TypeError',
         thrown(() => new /** @type {any} */ (WebContentsPreloadErrorEvent)('preload-error', {})).startsWith('TypeError'), true);
  assert('网页通道：WebContentsPreloadErrorEvent.error 不是 Error 抛 TypeError',
         thrown(() => new WebContentsPreloadErrorEvent('preload-error', { error: /** @type {any} */ ('boom') })).startsWith('TypeError'),
         true);
  const builtPreloadErr = new WebContentsPreloadErrorEvent('preload-error', { preloadPath: 'p.js', error: new Error('boom') });
  assert('网页通道：new WebContentsPreloadErrorEvent 字段保留',
         builtPreloadErr.preloadPath === 'p.js' && builtPreloadErr.error.message === 'boom', true);
  assert('网页通道：抛之前的那几句执行了，网页照常加载',
         await settled(faulty.webContents.executeJavaScript('window.beforeThrow + document.title')), '1会抛');

  // ===== No preload script configured =====
  await plain.webContents.loadURL(pageURL('没有通道'));
  assert('网页通道：没配预加载脚本，网页里没有通道',
         await settled(plain.webContents.executeJavaScript('typeof window.__nacreIPC')), 'undefined');

  await fs.remove(preDir);
  bridged.close();
  plain.webContents.close();
  faulty.webContents.close();
  activity.contentView = null;
}
