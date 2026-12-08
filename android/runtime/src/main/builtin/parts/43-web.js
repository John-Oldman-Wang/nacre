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
    addEventListenerOn,
    define,
    defineEventClass,
    defineNativeClass,
    describeValue,
    dispatchEventOn,
    kView,
    nativeCall,
    nativeCallAsync,
    nativeClassCallValue,
    partitionKey,
    onActivityRelease,
    requireAttached,
    sessionFor,
    toInteger,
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
  // The page's preload script called ipcRenderer.send
  const IpcMessageEvent = defineEventClass('WebContentsIpcMessageEvent', Event, {
    channel: ['string', ''], args: ['array', () => []],
  });
  // The preload script threw while running
  const PreloadErrorEvent = defineEventClass('WebContentsPreloadErrorEvent', Event, {
    preloadPath: ['string', ''], error: ['Error', null],
  }, {
    check(o, ctorName) {
      if (o.error === undefined) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.error is required");
      }
    },
  });
  // The page's process is gone. reason: 'crashed' means it crashed, 'killed' means the system ended
  // it to reclaim memory
  const RenderProcessGoneEvent = defineEventClass('WebContentsRenderProcessGoneEvent', Event, {
    reason: ['string', 'crashed'],
  });

  // A result of findInPage. activeMatchOrdinal counts from 1 (0 when nothing was found);
  // finalUpdate: the count is done (the system may report a partial count first)
  const FoundInPageEvent = defineEventClass('FoundInPageEvent', Event, {
    requestId: ['integer', 0], activeMatchOrdinal: ['integer', 0], matches: ['integer', 0],
    finalUpdate: ['boolean', false],
  }, {
    // Which request it answers has no sensible default: required, as PromiseRejectionEvent's promise
    check(o, ctorName) {
      if (o.requestId === undefined) {
        throw new TypeError("Failed to construct '" + ctorName + "': required member requestId is undefined.");
      }
    },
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
    // Set up the native web page first (moving to another activity recreates it, so it is set up
    // again)
    prepare(st, standIn);
    return standIn;
  }
  const configured = new WeakSet();   // stand-ins that have had the preload script installed
  const settingsOf = new WeakMap();   // stand-in -> the settings version it has

  // Before an operation on this native web page: set up the storage partition and the preload
  // script (once; it must come first), then the settings JS keeps (User-Agent, javascript) when
  // the page does not have the latest
  function prepare(st, standIn) {
    if ((st.preloadScript !== null || st.partition !== '') && !configured.has(standIn)) {
      configured.add(standIn);
      nativeCall(standIn, '@configure', [st.partition === '' ? null : st.partition, st.preloadScript]);
    }
    if (settingsOf.get(standIn) !== st.settingsVersion) {
      settingsOf.set(standIn, st.settingsVersion);
      nativeCall(standIn, '@settings', [st.userAgent, st.javascript]);
    }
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

  // ---- loadURL's options ----

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const notSupported = (message) => new DOMException('loadURL: ' + message, 'NotSupportedError');

  // Which native call loads it, and with what: { name, args }. Per Web IDL: null / undefined is
  // empty, and a member that is undefined counts as not given
  function loadOptions(url, options) {
    const o = options == null ? {} : options;
    if (!isObject(o)) throw new TypeError("loadURL: parameter 2 is not of type 'object'.");
    const headers = o.extraHeaders === undefined ? null : headersOf(toText(o.extraHeaders));
    let referrer = null;
    if (o.httpReferrer !== undefined) {
      referrer = toText(o.httpReferrer);
      try {
        new globalThis.URL(referrer);
      } catch {
        throw new TypeError('loadURL: httpReferrer is not a valid URL: ' + JSON.stringify(referrer));
      }
    }
    let base = null;
    if (o.baseURLForDataURL !== undefined) {
      base = toText(o.baseURLForDataURL);
      try {
        new globalThis.URL(base);
      } catch {
        throw new TypeError('loadURL: baseURLForDataURL is not a valid URL: ' + JSON.stringify(base));
      }
    }
    if (o.postData !== undefined) {
      const body = postBody(o.postData);
      // The system's POST takes only the URL and the body: no headers, and the body is always sent
      // as a form
      if (headers !== null) throw notSupported('postData cannot be sent with extraHeaders on Android');
      if (referrer !== null) throw notSupported('postData cannot be sent with httpReferrer on Android');
      return { name: 'postURL', args: [url, new globalThis.Blob([body])] };
    }
    // Only a data: URL takes a base URL (as on Electron)
    if (base !== null && /^data:/i.test(url)) {
      const { text, mimeType } = dataContent(url);
      return { name: 'loadData', args: [text, mimeType, base] };
    }
    if (referrer !== null) {
      const all = headers === null ? {} : headers;
      for (const name of Object.keys(all)) if (name.toLowerCase() === 'referer') delete all[name];
      all.Referer = referrer;
      return { name: 'loadURL', args: [url, all] };
    }
    return { name: 'loadURL', args: [url, headers] };
  }

  // "Name: value" lines, separated by \n (\r\n also works); empty lines are skipped
  function headersOf(text) {
    const out = {};
    for (const line of text.split(/\r?\n/)) {
      if (line.trim() === '') continue;
      const colon = line.indexOf(':');
      const name = colon < 0 ? '' : line.slice(0, colon).trim();
      if (name === '' || !/^[!#$%&'*+.^_\x60|~0-9A-Za-z-]+$/.test(name)) {
        throw new TypeError('loadURL: extraHeaders: ' + JSON.stringify(line) + ' is not a "Name: value" line');
      }
      out[name] = line.slice(colon + 1).trim();
    }
    return out;
  }

  // postData: an array of { type: 'rawData', bytes }, joined into one body. 'file' is Electron's
  // other kind, which the system cannot send
  function postBody(list) {
    if (!isObject(list) || typeof list[Symbol.iterator] !== 'function') {
      throw new TypeError('loadURL: postData must be an array, got ' + describeValue(list));
    }
    const parts = [];
    let size = 0;
    for (const item of list) {
      if (!isObject(item)) throw new TypeError('loadURL: postData: each item must be an object, got ' + describeValue(item));
      const type = toText(item.type);
      if (type === 'file') throw notSupported("postData of type 'file' is not supported on Android");
      if (type !== 'rawData') {
        throw new TypeError('loadURL: postData: type has no value "' + type + '"; expected one of: "rawData", "file"');
      }
      const bytes = item.bytes;
      let view;
      if (bytes instanceof ArrayBuffer) view = new Uint8Array(bytes);
      else if (ArrayBuffer.isView(bytes)) view = new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      else throw new TypeError('loadURL: postData: bytes must be an ArrayBuffer or a typed array, got ' + describeValue(bytes));
      parts.push(view);
      size += view.length;
    }
    const body = new Uint8Array(size);
    let at = 0;
    for (const part of parts) {
      body.set(part, at);
      at += part.length;
    }
    return body;
  }

  // The content of a data: URL as text, and its MIME type without parameters. The system loads text
  // with a base URL (as UTF-8), so the bytes are decoded here: percent-encoding, then base64 when
  // marked
  function dataContent(url) {
    const comma = url.indexOf(',');
    if (comma < 0) throw new TypeError('loadURL: the data: URL has no comma');
    const params = url.slice(5, comma).split(';').map((p) => p.trim());
    const base64 = params.length > 1 && params[params.length - 1].toLowerCase() === 'base64';
    const mimeType = params[0] === '' ? 'text/plain' : params[0];
    let bytes = percentDecode(url.slice(comma + 1));
    if (base64) {
      let binary = '';
      for (const b of bytes) binary += String.fromCharCode(b);
      const decoded = globalThis.atob(binary.replace(/\s+/g, ''));
      bytes = new Uint8Array(decoded.length);
      for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i);
    }
    return { text: new globalThis.TextDecoder().decode(bytes), mimeType };
  }

  function percentDecode(text) {
    const raw = new globalThis.TextEncoder().encode(text);
    const out = new Uint8Array(raw.length);
    const hex = (b) => (b >= 0x30 && b <= 0x39) || (b >= 0x41 && b <= 0x46) || (b >= 0x61 && b <= 0x66);
    let n = 0;
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] === 0x25 && i + 2 < raw.length && hex(raw[i + 1]) && hex(raw[i + 2])) {
        out[n++] = parseInt(String.fromCharCode(raw[i + 1], raw[i + 2]), 16);
        i += 2;
      } else {
        out[n++] = raw[i];
      }
    }
    return out.subarray(0, n);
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

  // When the page starts loading a new document (did-start-loading):
  // - The results of expressions are kept on the old page's window and can no longer be retrieved,
  //   so reject on the spot.
  // - The results of multiple statements come back through the system's callback. For scripts that
  //   already finished (say, it navigated the page away itself, or went back), the result is on its
  //   way and will come back, and when going back from the cache the "started loading" notification
  //   arrives ahead of the result (measured); for scripts that did not reach the old page in time,
  //   the system never calls back. So first run an empty script on the new page; when it comes
  //   back, those still missing are considered lost and rejected. If the empty script is lost too
  //   (the page changed again), do it again at the next did-start-loading; when the page is closed,
  //   abortExecs rejects them all
  const NAVIGATED = 'the page navigated before the script finished';
  function navigatedAway(st) {
    const waiting = [];
    for (const exec of [...st.execs]) {
      if (exec.statements) waiting.push(exec);
      else exec.reject(new DOMException('executeJavaScript: ' + NAVIGATED, 'AbortError'));
    }
    if (waiting.length === 0) return;
    const lost = () => {
      for (const exec of waiting) {
        if (st.execs.has(exec)) exec.reject(new DOMException('executeJavaScript: ' + NAVIGATED, 'AbortError'));
      }
    };
    const web = st.web;
    const standIn = web[kView].activity === null ? null : web[kView].standIn;
    if (standIn === null) { lost(); return; }
    nativeCallAsync(standIn, '@evaluate', ['0']).then(lost, lost);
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

  // Multiple statements: the system brings the result back once it finishes running. Also
  // registered in execs: when the script lands on an old page that is about to be replaced, the
  // system never calls the callback (measured), and without registering it would never settle. How
  // it is judged lost when the page starts loading a new document: see navigatedAway
  function runStatements(st, standIn, code) {
    return new Promise((resolve, reject) => {
      const exec = {
        statements: true,
        resolve: (v) => { st.execs.delete(exec); resolve(v); },
        reject: (e) => { st.execs.delete(exec); reject(e); },
      };
      st.execs.add(exec);
      const done = () => !st.execs.has(exec);
      const fail = (err) => { if (!done()) exec.reject(err); };
      nativeCallAsync(standIn, '@evaluate', [statementsScript(code)]).then((raw) => {
        if (done()) return;
        if (typeof raw !== 'string') { exec.resolve(undefined); return; }
        let r;
        try { r = JSON.parse(raw); } catch (err) { exec.reject(err); return; }
        // The page's security policy forbids eval: fall back to running directly, take the value
        // the system brings back, and exceptions cannot be caught
        if (r.t === 'e' && /^EvalError/.test(r.m) && /unsafe-eval/.test(r.m)) {
          nativeCallAsync(standIn, '@evaluate', [code]).then((v) => { if (!done()) exec.resolve(v); }, fail);
          return;
        }
        try { exec.resolve(decode(r)); } catch (err) { exec.reject(err); }
      }, fail);
    });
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

    // Whether it can move this many entries (negative is back)
    canGoToOffset(offset) {
      const n = integerArgument(arguments, offset, 'canGoToOffset');
      const standIn = forReading(historyContents.get(this), 'canGoToOffset');
      return standIn === null ? false : nativeCall(standIn, 'canGoBackOrForward', [n]);
    }
    // Moves this many entries; RangeError when there is no such entry
    goToOffset(offset) {
      const n = integerArgument(arguments, offset, 'goToOffset');
      const standIn = forAction(historyContents.get(this), 'goToOffset');
      if (nativeCall(standIn, 'canGoBackOrForward', [n]) !== true) {
        throw new RangeError(historyWhat('goToOffset') + ': there is no entry at offset ' + n);
      }
      nativeCall(standIn, 'goBackOrForward', [n]);
    }
    // Moves to the entry at this index (from 0); RangeError when there is no such entry
    goToIndex(index) {
      const i = integerArgument(arguments, index, 'goToIndex');
      const standIn = forAction(historyContents.get(this), 'goToIndex');
      const list = nativeCall(standIn, '@history', []);
      if (i < 0 || i >= list.entries.length) {
        throw new RangeError(historyWhat('goToIndex') + ': there is no entry at index ' + i + ' (there are ' +
                             list.entries.length + ')');
      }
      nativeCall(standIn, 'goBackOrForward', [i - list.index]);
    }
    // The index of the current entry, from 0; null when there is none
    getActiveIndex() {
      const { index } = historyList(this, 'getActiveIndex');
      return index < 0 ? null : index;
    }
    length() { return historyList(this, 'length').entries.length; }
    // { url, title } of the entry at this index; null when there is none
    getEntryAtIndex(index) {
      const i = integerArgument(arguments, index, 'getEntryAtIndex');
      const { entries } = historyList(this, 'getEntryAtIndex');
      return i >= 0 && i < entries.length ? Object.freeze({ url: entries[i].url, title: entries[i].title }) : null;
    }
    getAllEntries() {
      return historyList(this, 'getAllEntries').entries.map((e) => Object.freeze({ url: e.url, title: e.title }));
    }
    // Forgets every entry but the current one
    clear() { nativeCall(forAction(historyContents.get(this), 'clear'), 'clearHistory', []); }
  }
  const historyWhat = (method) => "Failed to execute '" + method + "' on 'NavigationHistory'";
  function integerArgument(args, v, method) {
    if (args.length < 1) throw new TypeError(historyWhat(method) + ': 1 argument required, but only 0 present.');
    return toInteger(v, historyWhat(method));
  }
  // The back / forward list: { index, entries: [{ url, title }] }; empty while not attached
  function historyList(history, what) {
    const standIn = forReading(historyContents.get(history), what);
    return standIn === null ? { index: -1, entries: [] } : nativeCall(standIn, '@history', []);
  }
  const historyOf = new WeakMap();   // WebContents -> NavigationHistory

  class WebContents extends EventTarget {
    constructor(token, web) {
      if (token !== kCreate) {
        throw new TypeError('Illegal constructor: WebContents is created by the system, not by new');
      }
      super();
      contentsState.set(this, {
        web, destroyed: false, crashed: false, activity: null, execs: new Set(),
        preloadPath: null, preloadScript: null, partition: '',
        userAgent: null, javascript: true, settingsVersion: 0, findRequests: 0,
      });
    }

    // Load a URL. Resolves when loaded; rejects on failure (NetworkError), or when superseded by
    // another load or stopped by stop() (AbortError). As on iOS, an empty rejection handler is
    // attached first, so code that only listens to events without awaiting the Promise does not get
    // an extra unhandled rejection
    //
    // options follow Electron: extraHeaders ("Name: value" lines), httpReferrer, postData (an array
    // of { type: 'rawData', bytes }, sent as a form POST), baseURLForDataURL (the base URL of a
    // data: URL's page, also its URL). Errors in options reject the Promise
    loadURL(url, options) {
      const standIn = forAction(this, 'loadURL');
      const text = toText(url);
      let loading;
      try {
        new globalThis.URL(text);
      } catch {
        loading = invalidURL('loadURL');
      }
      if (loading === undefined) {
        try {
          const load = loadOptions(text, options);
          loading = nativeCallAsync(standIn, load.name, load.args).then(settled);
        } catch (err) {
          loading = Promise.reject(err);
        }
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
      return expression === null ? runStatements(st, standIn, text) : runExpression(st, standIn, expression);
    }
    // Send a message to the page's preload script (received with ipcRenderer.on). Arguments are
    // passed as JSON, and what cannot be passed throws on the spot; if nobody receives it, it
    // is dropped
    send(channel, ...args) {
      const standIn = forAction(this, 'send');
      checkSendArgs(args);
      const argsText = JSON.stringify(args);
      nativeCall(standIn, '@ipcPost', ['{"kind":"deliver","channel":' + JSON.stringify(toText(channel)) +
                                       ',"args":' + argsText + '}']);
    }
    // Which partition this page's data is stored in. Pages in the same partition get the
    // same Session
    get session() { return sessionFor(stateOf(this).partition, 'session'); }
    // The request-response half: ipc.handle(channel, fn)
    get ipc() {
      stateOf(this);
      let ipc = ipcObjects.get(this);
      if (ipc === undefined) {
        ipc = new WebContentsIPC(kCreate, this);
        ipcObjects.set(this, ipc);
      }
      return ipc;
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

    // Finds text in the page and highlights the matches; results come as found-in-page events
    // stamped with the returned request id. Finding always ignores case on Android. findNext: move
    // to the next (forward) or previous match of the same text instead of starting over
    findInPage(text, options) {
      const where = "Failed to execute 'findInPage' on 'WebContents'";
      if (arguments.length < 1) throw new TypeError(where + ': 1 argument required, but only 0 present.');
      const t = toText(text);
      if (t === '') throw new TypeError(where + ': the text is empty');
      const o = options == null ? {} : options;
      if (!isObject(o)) throw new TypeError(where + ": parameter 2 is not of type 'object'.");
      const forward = o.forward === undefined ? true : Boolean(o.forward);
      const findNext = Boolean(o.findNext);
      if (Boolean(o.matchCase)) {
        throw new DOMException(where + ': matchCase is not supported on Android (finding always ignores case)',
                               'NotSupportedError');
      }
      const standIn = forAction(this, 'findInPage');
      const st = stateOf(this);
      const id = ++st.findRequests;
      nativeCall(standIn, 'findInPage', [t, forward, findNext, id]);
      return id;
    }
    // Ends finding and clears the highlight. Only 'clearSelection' exists on Android
    stopFindInPage(action) {
      const where = "Failed to execute 'stopFindInPage' on 'WebContents'";
      if (arguments.length < 1) throw new TypeError(where + ': 1 argument required, but only 0 present.');
      const a = toText(action);
      if (!STOP_ACTIONS.includes(a)) {
        throw new TypeError(where + ': action has no value "' + a + '"; expected one of: ' +
                            STOP_ACTIONS.map((n) => '"' + n + '"').join(', '));
      }
      if (a !== 'clearSelection') {
        throw new DOMException(where + ": '" + a + "' is not supported on Android; use 'clearSelection'",
                               'NotSupportedError');
      }
      nativeCall(forAction(this, 'stopFindInPage'), 'stopFindInPage', []);
    }

    // The User-Agent the page's requests and navigator.userAgent use. An empty string goes back to
    // the system's. Can be set before the view is attached
    setUserAgent(userAgent) {
      if (arguments.length < 1) {
        throw new TypeError("Failed to execute 'setUserAgent' on 'WebContents': 1 argument required, but only 0 present.");
      }
      const st = stateOf(this);
      if (st.destroyed) throw destroyedError('setUserAgent');
      const text = toText(userAgent);
      st.userAgent = text === '' ? null : text;
      st.settingsVersion++;
      const web = st.web;
      if (web[kView].activity !== null && !st.crashed) prepare(st, web[kView].standIn);
    }
    getUserAgent() {
      const st = stateOf(this);
      if (st.destroyed) throw destroyedError('getUserAgent');
      if (st.userAgent !== null) return st.userAgent;
      if (defaultUserAgent === null) defaultUserAgent = nativeClassCallValue('WebView', 'defaultUserAgent', []);
      return defaultUserAgent;
    }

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
  const STOP_ACTIONS = ['clearSelection', 'keepSelection', 'activateSelection'];
  let defaultUserAgent = null;   // the system's, asked once

  function destroy(contents, why) {
    const st = stateOf(contents);
    if (st.destroyed) return;
    st.destroyed = true;
    abortExecs(st, why);
    setTimeout(() => { dispatchEventOn(contents, new Event('destroyed')); }, 0);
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

  // ---- Messaging (part two) ----

  // Arguments to webContents.send(): first go through the single check for arbitrary data handed to
  // native (core's 07-plain-data.js). Checking only functions and Symbols is not enough: JSON would
  // silently turn a Date into a string and NaN into null, and replace objects that have toJSON
  function checkSendArgs(args) {
    for (let i = 0; i < args.length; i++) {
      ctx.checkPlainData(args[i], 'send: argument ' + (i + 1), { verb: 'sent', nulls: true });
    }
  }

  // Values crossing the message channel are always passed as JSON. JSON.stringify silently drops
  // functions, so check them here, as on iOS
  function stringifyForIPC(value, what) {
    return JSON.stringify(value, (key, item) => {
      if (typeof item === 'function' || typeof item === 'symbol') {
        throw new TypeError(what + ': ' + (typeof item) + 's cannot be sent');
      }
      return item;
    });
  }

  const ipcObjects = new WeakMap();   // WebContents -> WebContentsIPC
  const ipcOwners = new WeakMap();    // WebContentsIPC -> WebContents
  const ipcHandlers = new WeakMap();  // WebContents -> Map(channel -> handler)

  // webContents.ipc. Only the request-response half (handle); one-way messages go through the
  // ipc-message event. As on iOS
  class WebContentsIPC {
    constructor(token, contents) {
      if (token !== kCreate) {
        throw new TypeError('Illegal constructor: this object is created by the system, not by new');
      }
      ipcOwners.set(this, contents);
    }
    handle(channel, listener) {
      if (typeof listener !== 'function') {
        throw new TypeError('handle: the listener must be a function, got ' + describeValue(listener));
      }
      const contents = ipcOwners.get(this);
      let table = ipcHandlers.get(contents);
      if (table === undefined) { table = new Map(); ipcHandlers.set(contents, table); }
      const name = toText(channel);
      if (table.has(name)) throw new Error("Attempted to register a second handler for '" + name + "'");
      table.set(name, listener);
    }
    // No error even if it was never registered
    removeHandler(channel) {
      const table = ipcHandlers.get(ipcOwners.get(this));
      if (table !== undefined) table.delete(toText(channel));
    }
  }

  // The page invoked once: find the handler, wait for its result, reply. Must reply whichever path
  // it takes, otherwise the page side waits forever
  function answerInvoke(contents, id, channel, args) {
    const reply = (ok, value) => {
      const st = contentsState.get(contents);
      const standIn = st.web[kView].standIn;
      if (st.destroyed || standIn === null) return;
      try { nativeCall(standIn, '@ipcPost', [JSON.stringify({ kind: 'reply', id, ok, value })]); } catch { /* the page is gone */ }
    };
    const fail = (err) => reply(false, "Error invoking remote method '" + channel + "': " + err);
    const table = ipcHandlers.get(contents);
    const listener = table === undefined ? undefined : table.get(channel);
    if (listener === undefined) {
      fail(new Error("No handler registered for '" + channel + "'"));
      return;
    }
    Promise.resolve()
      .then(() => listener({ sender: contents }, ...args))
      .then((result) => { reply(true, result === undefined ? null : stringifyForIPC(result, 'ipc.handle')); })
      .catch(fail);
  }

  // The page side (the wrapper around the preload script). This runs in the page and is written as
  // text; it runs only in the main document. What the page sends goes through the __nacreIPC the
  // system injects, and replies and send from this side come back through its message event. The
  // ipcRenderer / contextBridge the preload script gets are function parameters, not globals. But
  // this is not isolation: the page's scripts can reach __nacreIPC just as well, so treat received
  // messages as untrusted input
  const IPC_BOOTSTRAP_HEAD = `(function () {
  if (window !== window.top) return;
  var port = window.__nacreIPC;
  if (!port) return;
  var listeners = new Map();
  var pending = new Map();
  var nextId = 1;
  function encode(what, value) {
    return JSON.stringify(value, function (key, item) {
      if (typeof item === 'function' || typeof item === 'symbol') {
        throw new TypeError(what + ': ' + (typeof item) + 's cannot be sent');
      }
      return item;
    });
  }
  function add(channel, listener, once) {
    if (typeof listener !== 'function') throw new TypeError('The listener must be a function');
    var name = String(channel);
    if (!listeners.has(name)) listeners.set(name, []);
    listeners.get(name).push({ listener: listener, once: once });
    return ipcRenderer;
  }
  function remove(channel, listener) {
    var list = listeners.get(String(channel));
    if (!list) return ipcRenderer;
    for (var i = 0; i < list.length; i++) {
      if (list[i].listener === listener) { list.splice(i, 1); break; }
    }
    return ipcRenderer;
  }
  function deliver(channel, args) {
    var list = listeners.get(channel);
    if (!list) return;
    list.slice().forEach(function (entry) {
      if (entry.once) remove(channel, entry.listener);
      try { entry.listener.apply(null, [{ sender: ipcRenderer }].concat(args)); }
      catch (error) { console.error(error); }
    });
  }
  port.addEventListener('message', function (e) {
    var m;
    try { m = JSON.parse(e.data); } catch (err) { return; }
    if (m.kind === 'reply') {
      var waiting = pending.get(m.id);
      if (!waiting) return;
      pending.delete(m.id);
      if (m.ok) waiting.resolve(typeof m.value === 'string' ? JSON.parse(m.value) : undefined);
      else waiting.reject(new Error(m.value));
    } else if (m.kind === 'deliver') {
      deliver(String(m.channel), Array.isArray(m.args) ? m.args : []);
    }
  });
  var ipcRenderer = {
    send: function (channel) {
      port.postMessage(encode('ipcRenderer.send',
        { kind: 'send', channel: String(channel), args: Array.prototype.slice.call(arguments, 1) }));
    },
    invoke: function (channel) {
      var id = nextId++;
      var text = encode('ipcRenderer.invoke',
        { kind: 'invoke', id: id, channel: String(channel), args: Array.prototype.slice.call(arguments, 1) });
      return new Promise(function (resolve, reject) {
        pending.set(id, { resolve: resolve, reject: reject });
        port.postMessage(text);
      });
    },
    on: function (channel, listener) { return add(channel, listener, false); },
    addListener: function (channel, listener) { return add(channel, listener, false); },
    once: function (channel, listener) { return add(channel, listener, true); },
    off: remove,
    removeListener: remove,
    removeAllListeners: function (channel) {
      if (channel === undefined) listeners.clear(); else listeners.delete(String(channel));
      return ipcRenderer;
    }
  };
  var contextBridge = {
    exposeInMainWorld: function (key, api) {
      if (key in window) throw new Error('Cannot bind an API on top of an existing property on the window object');
      Object.defineProperty(window, key, { value: api, enumerable: true, writable: false, configurable: false });
    }
  };
  port.postMessage('{"kind":"hello"}');
  try {
    (function (ipcRenderer, contextBridge) {
`;
  const IPC_BOOTSTRAP_TAIL = `
    })(ipcRenderer, contextBridge);
  } catch (error) {
    port.postMessage(JSON.stringify({ kind: 'preload-error', error: String(error) }));
  }
})();`;

  // A message from the page (untrusted input: anything of the wrong type is dropped)
  function received(contents, text) {
    let m;
    try { m = JSON.parse(text); } catch { return; }
    if (m === null || typeof m !== 'object') return;
    const st = contentsState.get(contents);
    if (m.kind === 'send' && typeof m.channel === 'string' && Array.isArray(m.args)) {
      dispatchEventOn(contents, new IpcMessageEvent('ipc-message', { channel: m.channel, args: m.args }));
    } else if (m.kind === 'invoke' && typeof m.channel === 'string' && Array.isArray(m.args) &&
               Number.isInteger(m.id)) {
      answerInvoke(contents, m.id, m.channel, m.args);
    } else if (m.kind === 'preload-error' && st.preloadPath !== null) {
      dispatchEventOn(contents, new PreloadErrorEvent('preload-error', {
        preloadPath: st.preloadPath, error: new Error(String(m.error)),
      }));
    }
  }

  // ---- Internal events native dispatches on the view, forwarded to webContents ----

  function forward(web, type, make) {
    addEventListenerOn(web, '@' + type, (e) => {
      const contents = webContentsOf.get(web);
      const st = contentsState.get(contents);
      if (st.destroyed) return;
      dispatchEventOn(contents, make(e, st));
    });
  }

  function listen(web) {
    forward(web, 'did-start-loading', (e, st) => {
      navigatedAway(st);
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
    forward(web, 'found-in-page', (e) => new FoundInPageEvent('found-in-page', {
      requestId: e.requestId, activeMatchOrdinal: e.activeMatchOrdinal, matches: e.matches,
      finalUpdate: e.finalUpdate,
    }));
    forward(web, 'page-title-updated', (e) => new PageTitleUpdatedEvent('page-title-updated', { title: e.title }));
    forward(web, 'console-message', (e) => new ConsoleMessageEvent('console-message', {
      level: e.level, message: e.message, lineNumber: e.lineNumber, sourceId: e.sourceId,
    }));
    forward(web, 'render-process-gone', (e, st) => {
      st.crashed = true;
      abortExecs(st, "the web page's process is gone");
      return new RenderProcessGoneEvent('render-process-gone', { reason: e.reason });
    });
    addEventListenerOn(web, '@ipc', (e) => {
      const contents = webContentsOf.get(web);
      if (contentsState.get(contents).destroyed) return;
      received(contents, String(e.detail));
    });
    // Dispatched synchronously and cancelable: if a listener calls preventDefault(), tell the
    // system not to navigate
    addEventListenerOn(web, '@will-navigate', (e) => {
      const contents = webContentsOf.get(web);
      if (contentsState.get(contents).destroyed) { e.preventDefault(); return; }
      const ask = new WillNavigateEvent('will-navigate', {
        url: e.url, isMainFrame: e.isMainFrame, hasGesture: e.hasGesture, cancelable: true,
      });
      dispatchEventOn(contents, ask);
      if (ask.defaultPrevented) e.preventDefault();
    });
  }

  // ---- WebView ----

  // new WebView({ webPreferences: { preload } }): set at creation and never changed afterward (an
  // exception to the rule that views take no arguments at new). Per Web IDL: null / undefined is
  // treated as empty, and a member that is undefined counts as not given. The preload script is
  // read and syntax-checked here (by creating a function with the runtime's own engine, parsed but
  // not run): what gets injected is one whole script, and if the preload script has a syntax error
  // none of it runs, with no error reported at all
  function readPreferences(options) {
    const prefs = options == null || options.webPreferences == null ? {} : options.webPreferences;
    const partition = prefs.partition === undefined ? '' : partitionKey(prefs.partition, 'WebView');
    // Whether the page's scripts run (Electron's default: they do)
    const javascript = prefs.javascript === undefined ? true : Boolean(prefs.javascript);
    if (prefs.preload === undefined) return { partition, javascript, path: null, script: null };
    const path = toText(prefs.preload);
    if (path === '') throw new TypeError('preload: the path is empty');
    if (nativeClassCallValue('WebView', 'supportsPreload', []) !== true) {
      throw new DOMException('WebView: webPreferences.preload needs a newer Android System WebView ' +
                             '(DOCUMENT_START_SCRIPT and WEB_MESSAGE_LISTENER)', 'NotSupportedError');
    }
    const source = nativeClassCallValue('WebView', 'readPreload', [path]);
    try {
      new Function('ipcRenderer', 'contextBridge', source);
    } catch (err) {
      throw new SyntaxError('preload ' + path + ': ' + (err && err.message));
    }
    return { partition, javascript, path, script: IPC_BOOTSTRAP_HEAD + source + IPC_BOOTSTRAP_TAIL };
  }

  class WebView extends View {
    constructor(options) {
      const prefs = readPreferences(options);
      super();
      const contents = new WebContents(kCreate, this);
      const st = contentsState.get(contents);
      st.partition = prefs.partition;
      st.javascript = prefs.javascript;
      st.preloadPath = prefs.path;
      st.preloadScript = prefs.script;
      webContentsOf.set(this, contents);
      webs.add(new WeakRef(this));
      listen(this);
    }
    get webContents() { return webContentsOf.get(this); }

    // Process-wide: whether Chrome's DevTools (chrome://inspect) can inspect the App's pages.
    // Defaults to false. The system has no way to read it, so this reads back what was written
    static get webContentsDebuggingEnabled() { return debugging; }
    static set webContentsDebuggingEnabled(value) {
      const on = Boolean(value);
      nativeClassCallValue('WebView', 'setWebContentsDebuggingEnabled', [on]);
      debugging = on;
    }
  }
  let debugging = false;
  defineNativeClass('WebView', WebView);
})
