// Web pages, part one: WebView and webContents. The native side is WebViewDomain.kt.
//
// Shaped like this group on iOS (which follows Electron): WebView is the view (extends View in JS;
// what is inside is managed by the system), and webContents is the page inside it. WebContents is
// not a Java class but a JS object here: its actions are forwarded to the native web page (the
// stand-in) created when the view is attached to an activity.
//
// - With no activity attached there is no web page: actions such as loading and running scripts
//   throw InvalidStateError on the spot; the readers give the "not loaded yet" values.
// - After close(), or after the activity is destroyed, the page can no longer be used: everything
//   except isDestroyed(), isCrashed() and close() throws on the spot.
// - Internal events native dispatches on the view (starting with @) are turned into events on
//   webContents here. will-navigate is dispatched synchronously and is cancelable.
// - executeJavaScript follows iOS: when the whole thing is one expression it awaits its Promise;
//   with multiple statements it takes the last value without awaiting. Results from the page are
//   brought back as JSON. The system's evaluateJavascript does not await Promises and does not
//   report exceptions thrown in the page, so expressions run wrapped in an async function, with the
//   result put into a slot in the page and polled from here; multiple statements run with (0,
//   eval), which catches exceptions and lets function declarations reach the page's global scope.
//   When the page's security policy forbids eval, it falls back to running directly (exceptions
//   cannot be caught).
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    DOMException,
    Event,
    EventTarget,
    define,
    defineEventClass,
    defineNativeClass,
    kView,
    nativeCall,
    nativeCallAsync,
    onActivityRelease,
    requireAttached,
    toText,
  } = ctx;
  const { View } = globalThis;

  // ---- Event classes ----

  // The page wants to navigate to another URL by itself, and has not started yet. hasGesture:
  // started by a user tap
  const WillNavigateEvent = defineEventClass('WebContentsWillNavigateEvent', Event, {
    url: ['string', ''], isMainFrame: ['boolean', true], hasGesture: ['boolean', false],
  });
  // The page switched to a new document. httpResponseCode: the status code when the server answered
  // 400 or above, otherwise null (the system does not report successful status codes)
  const DidNavigateEvent = defineEventClass('WebContentsDidNavigateEvent', Event, {
    url: ['string', ''], httpResponseCode: ['any', null],
  });
  const DidFailLoadEvent = defineEventClass('WebContentsDidFailLoadEvent', Event, {
    errorCode: ['integer', 0], errorDescription: ['string', ''], validatedURL: ['string', ''],
    isMainFrame: ['boolean', true],
  });
  const PageTitleUpdatedEvent = defineEventClass('WebContentsPageTitleUpdatedEvent', Event, {
    title: ['string', ''],
  });
  const ConsoleMessageEvent = defineEventClass('WebContentsConsoleMessageEvent', Event, {
    level: ['string', 'info'], message: ['string', ''], lineNumber: ['integer', 0], sourceId: ['string', ''],
  });
  // The page's process is gone. reason: 'crashed' means it crashed, 'killed' means the system ended
  // it to reclaim memory
  const RenderProcessGoneEvent = defineEventClass('WebContentsRenderProcessGoneEvent', Event, {
    reason: ['string', 'crashed'],
  });

  // ---- WebContents ----

  const kCreate = Symbol('create');
  const contentsState = new WeakMap();   // WebContents -> { web, destroyed, crashed, activity, execs }
  const webContentsOf = new WeakMap();   // WebView -> WebContents

  function stateOf(contents) {
    const st = contentsState.get(contents);
    if (st === undefined) throw new TypeError('Illegal invocation');
    return st;
  }

  function destroyedError(what) {
    return new DOMException("Failed to execute '" + what + "' on 'WebContents': the web contents is destroyed",
                            'InvalidStateError');
  }

  // Readers: throw if destroyed; give the "not loaded yet" value (null) if not attached; return the
  // stand-in if attached
  function forReading(contents, what) {
    const st = stateOf(contents);
    if (st.destroyed) throw destroyedError(what);
    const web = st.web;
    return web[kView].activity === null ? null : web[kView].standIn;
  }

  // Actions: throw if destroyed or the process is gone; throw if not attached (requireAttached).
  // Records which activity, so the page is destroyed along with the activity
  function forAction(contents, what) {
    const st = stateOf(contents);
    if (st.destroyed) throw destroyedError(what);
    if (st.crashed) {
      throw new DOMException("Failed to execute '" + what + "' on 'WebContents': the web page's process is gone; " +
                             'create a new WebView', 'InvalidStateError');
    }
    const standIn = requireAttached(st.web, what);
    st.activity = st.web[kView].activity;
    return standIn;
  }

  // Turn the {"@error": …} native resolves with into a DOMException, with the system's error
  // as cause
  function settled(result) {
    if (result !== null && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, '@error')) {
      const { name, message, cause } = result['@error'];
      const error = new DOMException(message, name);
      if (cause !== undefined) {
        const platform = new Error(cause.message);
        define(platform, 'name', cause.name);
        define(platform, 'code', cause.code);
        define(error, 'cause', platform);
      }
      throw error;
    }
    return undefined;
  }

  function invalidURL(what) {
    return Promise.reject(new TypeError(what + ': the url is invalid'));
  }

  // ---- executeJavaScript ----

  // When the whole thing is one expression (await allowed), return it without the trailing
  // semicolon; otherwise null. As on iOS
  const AsyncFunction = (async function () {}).constructor;
  function asExpression(code) {
    const trimmed = code.replace(/[\s;]+$/, '');
    const head = trimmed.trimStart();
    if (head === '' || head[0] === '{' || /^(async\s+function|function|class)\b/.test(head)) return null;
    try {
      new AsyncFunction('return (' + trimmed + '\n)');
      return trimmed;
    } catch {
      return null;
    }
  }

  // The snippets below run in the page and are written as text. Results are encoded as { t, j | m
  // }: j is JSON, m is the error's original text
  const ENCODE = 'function(v){if(typeof v==="function")return{t:"f"};' +
                 'if(typeof Node!=="undefined"&&v instanceof Node)return{t:"n"};' +
                 'var j=JSON.stringify(v);return j===undefined?{t:"u"}:{t:"j",j:j}}';
  const BOX = 'var k=Symbol.for("nacre.exec"),b=window[k];' +
              'if(!b){b={};Object.defineProperty(window,k,{value:b})}';
  const expressionScript = (id, expression) =>
    '(function(){' + BOX + 'var enc=' + ENCODE + ';(async function(){return (\n' + expression + '\n)})()' +
    '.then(function(v){b[' + id + ']=enc(v)},function(e){b[' + id + ']={t:"e",m:String(e)}});return 1})()';
  const pollScript = (id) =>
    '(function(){var b=window[Symbol.for("nacre.exec")];if(!b||!(' + id + ' in b))return null;' +
    'var r=b[' + id + '];delete b[' + id + '];return JSON.stringify(r)})()';
  const statementsScript = (code) =>
    '(function(){var enc=' + ENCODE + ';try{var v=(0,eval)(' + JSON.stringify(code) + ')}' +
    'catch(e){return JSON.stringify({t:"e",m:String(e)})}' +
    'if(v&&typeof v.then==="function")return JSON.stringify({t:"p"});return JSON.stringify(enc(v))})()';

  function decode(r) {
    switch (r.t) {
      case 'j': return JSON.parse(r.j);
      case 'u': return undefined;
      case 'f': throw new TypeError('executeJavaScript: the result is a function and cannot be sent back');
      case 'n': throw new TypeError('executeJavaScript: the result is a DOM node and cannot be sent back');
      case 'p':
        throw new TypeError('executeJavaScript: the result of multiple statements is a Promise and is not awaited; ' +
                            'write a single expression to wait for it');
      default: throw new Error(r.m);
    }
  }

  let nextExec = 1;

  function abortExecs(st, why) {
    for (const exec of st.execs) exec.reject(new DOMException('executeJavaScript: ' + why, 'AbortError'));
    st.execs.clear();
  }

  function runExpression(st, standIn, expression) {
    return new Promise((resolve, reject) => {
      const id = nextExec++;
      const exec = {
        resolve: (v) => { st.execs.delete(exec); resolve(v); },
        reject: (e) => { st.execs.delete(exec); reject(e); },
      };
      st.execs.add(exec);
      const done = () => !st.execs.has(exec);
      const poll = () => {
        if (done()) return;
        nativeCallAsync(standIn, '@evaluate', [pollScript(id)]).then((raw) => {
          if (done()) return;
          if (typeof raw !== 'string') { setTimeout(poll, 20); return; }
          try { exec.resolve(decode(JSON.parse(raw))); } catch (err) { exec.reject(err); }
        }, (err) => { if (!done()) exec.reject(err); });
      };
      nativeCallAsync(standIn, '@evaluate', [expressionScript(id, expression)])
        .then(() => { poll(); }, (err) => { if (!done()) exec.reject(err); });
    });
  }

  async function runStatements(standIn, code) {
    const raw = await nativeCallAsync(standIn, '@evaluate', [statementsScript(code)]);
    if (typeof raw !== 'string') return undefined;
    const r = JSON.parse(raw);
    // The page's security policy forbids eval: fall back to running directly, take the value
    // the system brings back, and exceptions cannot be caught
    if (r.t === 'e' && /^EvalError/.test(r.m) && /unsafe-eval/.test(r.m)) {
      return nativeCallAsync(standIn, '@evaluate', [code]);
    }
    return decode(r);
  }

  // ---- Navigation history ----

  const historyContents = new WeakMap();   // NavigationHistory -> WebContents
  class NavigationHistory {
    constructor(token, contents) {
      if (token !== kCreate) {
        throw new TypeError('Illegal constructor: NavigationHistory is created by the system, not by new');
      }
      historyContents.set(this, contents);
    }
    canGoBack() {
      const standIn = forReading(historyContents.get(this), 'canGoBack');
      return standIn === null ? false : nativeCall(standIn, 'canGoBack', []);
    }
    canGoForward() {
      const standIn = forReading(historyContents.get(this), 'canGoForward');
      return standIn === null ? false : nativeCall(standIn, 'canGoForward', []);
    }
    // Does nothing when it cannot go back or forward
    goBack() { nativeCall(forAction(historyContents.get(this), 'goBack'), 'goBack', []); }
    goForward() { nativeCall(forAction(historyContents.get(this), 'goForward'), 'goForward', []); }
  }
  const historyOf = new WeakMap();   // WebContents -> NavigationHistory

  class WebContents extends EventTarget {
    constructor(token, web) {
      if (token !== kCreate) {
        throw new TypeError('Illegal constructor: WebContents is created by the system, not by new');
      }
      super();
      contentsState.set(this, { web, destroyed: false, crashed: false, activity: null, execs: new Set() });
    }

    // Load a URL. Resolves when loaded; rejects on failure (NetworkError), or when superseded by
    // another load or stopped by stop() (AbortError). As on iOS, an empty rejection handler is
    // attached first, so code that only listens to events without awaiting the Promise does not get
    // an extra unhandled rejection
    loadURL(url) {
      const standIn = forAction(this, 'loadURL');
      const text = toText(url);
      let loading;
      try {
        new globalThis.URL(text);
        loading = nativeCallAsync(standIn, 'loadURL', [text]).then(settled);
      } catch {
        loading = invalidURL('loadURL');
      }
      loading.catch(() => {});
      return loading;
    }
    // Load a local web page file. A relative path is relative to the project's assets/; an absolute
    // path is a file on disk. options follow Electron: query (an object), search (a string), hash;
    // when both are given, search wins
    loadFile(filePath, options) {
      const standIn = forAction(this, 'loadFile');
      const o = options == null ? {} : options;
      let search = '';
      if (o.search !== undefined) search = toText(o.search);
      else if (o.query !== undefined) search = new globalThis.URLSearchParams(o.query).toString();
      if (search !== '' && search[0] !== '?') search = '?' + search;
      let hash = o.hash === undefined ? '' : toText(o.hash);
      if (hash !== '' && hash[0] !== '#') hash = '#' + hash;
      const loading = nativeCallAsync(standIn, 'loadFile', [toText(filePath), search + hash]).then(settled);
      loading.catch(() => {});
      return loading;
    }
    executeJavaScript(code) {
      const standIn = forAction(this, 'executeJavaScript');
      const st = stateOf(this);
      const text = toText(code);
      const expression = asExpression(text);
      return expression === null ? runStatements(standIn, text) : runExpression(st, standIn, expression);
    }
    stop() { nativeCall(forAction(this, 'stop'), 'stop', []); }
    reload() { nativeCall(forAction(this, 'reload'), 'reload', []); }

    getURL() {
      const standIn = forReading(this, 'getURL');
      return standIn === null ? '' : nativeCall(standIn, 'getURL', []);
    }
    getTitle() {
      const standIn = forReading(this, 'getTitle');
      return standIn === null ? '' : nativeCall(standIn, 'getTitle', []);
    }
    isLoading() {
      const standIn = forReading(this, 'isLoading');
      return standIn === null ? false : nativeCall(standIn, 'isLoading', []);
    }
    isCrashed() { return stateOf(this).crashed; }
    isDestroyed() { return stateOf(this).destroyed; }

    // Destroy this page: stop loading and clear it. Afterwards everything except isDestroyed(),
    // isCrashed() and close() throws on the spot. The WebView itself remains
    close() {
      const st = stateOf(this);
      if (st.destroyed) return;
      const web = st.web;
      if (web[kView].activity !== null && web[kView].standIn !== null) nativeCall(web[kView].standIn, 'close', []);
      destroy(this, 'the web contents was closed');
    }

    get navigationHistory() {
      let history = historyOf.get(this);
      if (history === undefined) {
        history = new NavigationHistory(kCreate, this);
        historyOf.set(this, history);
      }
      return history;
    }
  }
  define(globalThis, 'WebContents', WebContents);

  function destroy(contents, why) {
    const st = stateOf(contents);
    if (st.destroyed) return;
    st.destroyed = true;
    abortExecs(st, why);
    setTimeout(() => { contents.dispatchEvent(new Event('destroyed')); }, 0);
  }

  // When an activity is destroyed, the pages used on it are destroyed along with it. Only weak
  // references to the created WebViews are kept, so they can still be collected
  const webs = new Set();   // WeakRef<WebView>
  onActivityRelease((activity) => {
    for (const ref of webs) {
      const web = ref.deref();
      if (web === undefined) { webs.delete(ref); continue; }
      const contents = webContentsOf.get(web);
      if (contentsState.get(contents).activity === activity) destroy(contents, 'the activity was destroyed');
    }
  });

  // ---- Internal events native dispatches on the view, forwarded to webContents ----

  function forward(web, type, make) {
    EventTarget.prototype.addEventListener.call(web, '@' + type, (e) => {
      const contents = webContentsOf.get(web);
      const st = contentsState.get(contents);
      if (st.destroyed) return;
      contents.dispatchEvent(make(e, st));
    });
  }

  function listen(web) {
    forward(web, 'did-start-loading', (e, st) => {
      abortExecs(st, 'the page navigated before the script finished');
      return new Event('did-start-loading');
    });
    forward(web, 'did-navigate', (e) => new DidNavigateEvent('did-navigate', {
      url: e.url, httpResponseCode: e.httpResponseCode,
    }));
    forward(web, 'did-finish-load', () => new Event('did-finish-load'));
    forward(web, 'did-fail-load', (e) => new DidFailLoadEvent('did-fail-load', {
      errorCode: e.errorCode, errorDescription: e.errorDescription, validatedURL: e.validatedURL,
      isMainFrame: e.isMainFrame,
    }));
    forward(web, 'did-stop-loading', () => new Event('did-stop-loading'));
    forward(web, 'page-title-updated', (e) => new PageTitleUpdatedEvent('page-title-updated', { title: e.title }));
    forward(web, 'console-message', (e) => new ConsoleMessageEvent('console-message', {
      level: e.level, message: e.message, lineNumber: e.lineNumber, sourceId: e.sourceId,
    }));
    forward(web, 'render-process-gone', (e, st) => {
      st.crashed = true;
      abortExecs(st, "the web page's process is gone");
      return new RenderProcessGoneEvent('render-process-gone', { reason: e.reason });
    });
    // Dispatched synchronously and cancelable: if a listener calls preventDefault(), tell the
    // system not to navigate
    EventTarget.prototype.addEventListener.call(web, '@will-navigate', (e) => {
      const contents = webContentsOf.get(web);
      if (contentsState.get(contents).destroyed) { e.preventDefault(); return; }
      const ask = new WillNavigateEvent('will-navigate', {
        url: e.url, isMainFrame: e.isMainFrame, hasGesture: e.hasGesture, cancelable: true,
      });
      contents.dispatchEvent(ask);
      if (ask.defaultPrevented) e.preventDefault();
    });
  }

  // ---- WebView ----

  class WebView extends View {
    constructor() {
      super();
      const contents = new WebContents(kCreate, this);
      webContentsOf.set(this, contents);
      webs.add(new WeakRef(this));
      listen(this);
    }
    get webContents() { return webContentsOf.get(this); }
  }
  defineNativeClass('WebView', WebView);
})
