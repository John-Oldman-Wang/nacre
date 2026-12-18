// Web pages: WebView and the webContents inside it.
//
// Shaped after Electron's BrowserWindow / WebContentsView: the view handles placement, and
// webContents handles loading and navigation. Method and event names are taken from Electron's
// webContents.

/** Events that can be listened to on `webContents`. The names are taken from Electron. */
type WebContentsEventType =
  | 'will-navigate'
  | 'did-start-loading'
  | 'did-stop-loading'
  | 'did-finish-load'
  | 'did-fail-load'
  | 'did-navigate'
  | 'page-title-updated'
  | 'ipc-message'
  | 'preload-error'
  | 'console-message'
  | 'new-window'
  | 'render-process-gone'
  | 'destroyed';

/** The layer inside `new WebView({ webPreferences })`. Cannot be changed after creation. */
interface WebPreferences {
  /**
   * Which store the page's data (cookies, localStorage, cache) lives in.
   *
   * - omitted: the default store, persisted to disk, still there on the next launch
   * - `'persist:name'`: persisted to disk, shared by pages with the same name
   * - `'name'`: in memory only, shared by pages with the same name, gone when the app exits
   */
  partition?: string;
  /**
   * Path of the preload script. A relative path is relative to the app bundle; an absolute path is
   * used as-is.
   *
   * This script runs **before** each page's own scripts, and only in the main document (not in
   * `<iframe>`s). It can use two names: `ipcRenderer` (exchanging messages with the app) and
   * `contextBridge` (exposing things on the page's `window`).
   *
   * If the file cannot be read or has a syntax error, `new WebView` throws right away.
   */
  preload?: string;
  /**
   * Whether the page's own scripts run. Defaults to `true`. When `false`, neither `<script>` nor
   * `javascript:` URLs execute; the preload script and `executeJavaScript()` still work.
   */
  javascript?: boolean;
}

/**
 * What caused a navigation.
 *
 * - `'linkActivated'`: a link was tapped
 * - `'formSubmitted'`: a form was submitted
 * - `'backForward'`: the page went back or forward itself (`history.back()`)
 * - `'reload'`: the page reloaded itself (`location.reload()`)
 * - `'formResubmitted'`: a form was resubmitted (going back to a page produced by a POST)
 * - `'other'`: everything else, most commonly a script changing `location`
 */
type WebNavigationType =
  | 'linkActivated'
  | 'formSubmitted'
  | 'backForward'
  | 'reload'
  | 'formResubmitted'
  | 'other';

/**
 * The `will-navigate` event: the page itself is about to go to another address and has not
 * started yet.
 *
 * Call `preventDefault()` and it does not go; the page stays where it is.
 *
 * ```js
 * contents.addEventListener('will-navigate', (e) => {
 *   if (!e.url.startsWith('https://my.app/')) e.preventDefault();
 * });
 * ```
 */
declare class WebContentsWillNavigateEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<WebContentsWillNavigateEvent, 'url' | 'isMainFrame' | 'navigationType'>>);
  /** The address it is going to. */
  readonly url: string;
  /** Always `true`: navigations inside an `<iframe>` do not dispatch this event. */
  readonly isMainFrame: boolean;
  /** What caused this navigation. **Electron does not have this field.** */
  readonly navigationType: WebNavigationType;
}

/** The `did-fail-load` event. */
declare class WebContentsDidFailLoadEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<WebContentsDidFailLoadEvent, 'errorCode' | 'errorDescription' | 'validatedURL' | 'isMainFrame'>>);
  /**
   * The system's error code. Common ones: `-999` stopped or superseded by another navigation,
   * `-1003` the host name cannot be resolved, `-1009` no network, `-1001` timed out.
   *
   * **Not Electron's set of numbers** (those are Chromium error codes).
   */
  readonly errorCode: number;
  /**
   * A text description of the error. It follows the system language; use it only for logging, not
   * for decisions.
   */
  readonly errorDescription: string;
  /** The address that failed to load. An empty string when unavailable. */
  readonly validatedURL: string;
  /** Always `true`: failures in subframes are not reported here. */
  readonly isMainFrame: boolean;
}

/** The `did-navigate` event: the page switched to a new document. */
declare class WebContentsDidNavigateEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<WebContentsDidNavigateEvent, 'url' | 'httpResponseCode'>>);
  /** The new address. */
  readonly url: string;
  /** The HTTP status code. `-1` for non-HTTP navigations (`data:`, `about:`). */
  readonly httpResponseCode: number;
}

/**
 * The `ipc-message` event: the page's preload script called `ipcRenderer.send(channel, ...args)`.
 *
 * Any script in the page can send such messages; treat them as untrusted input.
 */
declare class WebContentsIpcMessageEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<WebContentsIpcMessageEvent, 'channel' | 'args'>>);
  /** The channel name. */
  readonly channel: string;
  /** The arguments following the channel name. Passed as JSON. */
  readonly args: unknown[];
}

/** The `preload-error` event: the preload script threw an exception while running. */
declare class WebContentsPreloadErrorEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<WebContentsPreloadErrorEvent, 'preloadPath' | 'error'>>);
  /** The path given when the `WebView` was created. */
  readonly preloadPath: string;
  /** The error that was thrown. `message` is the result of `String(error)` on the page side. */
  readonly error: Error;
}

/** The first argument passed to an `ipc.handle` handler. */
interface WebContentsIpcInvokeEvent {
  /** The page that sent the request. */
  readonly sender: WebContents;
}

/**
 * Request-response messaging. Get it from `webContents.ipc`; you cannot create one yourself.
 *
 * ```js
 * contents.ipc.handle('get-user', async (event, id) => {
 *   return { id, name: 'Alice' };
 * });
 * // In the page's preload script: const user = await ipcRenderer.invoke('get-user', 7)
 * ```
 */
interface WebContentsIPC {
  /**
   * Register the handler for a channel. Its return value (or the value its returned Promise
   * fulfills with) is the result of `ipcRenderer.invoke` on the page side; if it throws, the page
   * side rejects. A channel can have only one handler; registering again throws.
   */
  handle(
    channel: string,
    listener: (event: WebContentsIpcInvokeEvent, ...args: any[]) => unknown,
  ): void;
  /** Remove a channel's handler. Not an error if none was registered. */
  removeHandler(channel: string): void;
}

/** The `page-title-updated` event. */
declare class WebContentsPageTitleUpdatedEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<WebContentsPageTitleUpdatedEvent, 'title'>>);
  /** The new title. At the moment of switching pages it first becomes an empty string. */
  readonly title: string;
}

/**
 * The `console-message` event: the page called a `console` method, or an exception went uncaught.
 *
 * Note: Under `WKWebView`'s same-origin error redaction rules, uncaught errors from cross-origin
 * scripts without CORS (or async callbacks such as `setTimeout` inside cross-origin scripts even
 * with CORS) and async / external-script errors inside `file://` pages loaded via `loadFile()`
 * arrive redacted as `'Uncaught Script error.'` with `lineNumber: 0`.
 */
declare class WebContentsConsoleMessageEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<WebContentsConsoleMessageEvent, 'level' | 'message' | 'lineNumber' | 'sourceId'>>);
  /**
   * `'info'` (`log`, `info`), `'warning'`, `'error'` (including uncaught exceptions), `'debug'`.
   */
  readonly level: 'info' | 'warning' | 'error' | 'debug';
  /** The arguments joined with spaces. */
  readonly message: string;
  /** The line it was called on. 0 when unavailable. */
  readonly lineNumber: number;
  /**
   * The file it was called from: a script file or the page's address. An empty string when
   * unavailable.
   */
  readonly sourceId: string;
}

/**
 * The `new-window` event: the page asked to open a new window (for example `<a target="_blank">`
 * or `window.open()`).
 *
 * The runtime never creates or navigates a new window automatically; listen to this event and decide
 * whether to load `e.url` in place, push a new page, or open an external browser.
 */
declare class WebContentsNewWindowEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<WebContentsNewWindowEvent, 'url' | 'isMainFrame' | 'navigationType'>>);
  /** The target URL requested by the page, or `''` if empty. */
  readonly url: string;
  /** Whether the request originated from the main frame (`false` if inside an `<iframe>`). */
  readonly isMainFrame: boolean;
  /** What caused this request. */
  readonly navigationType: WebNavigationType;
}

/** The event object for each event name. `addEventListener` types the callback's argument by it. */
interface WebContentsEventMap {
  'will-navigate': WebContentsWillNavigateEvent;
  'did-start-loading': Event;
  'did-stop-loading': Event;
  'did-finish-load': Event;
  'did-fail-load': WebContentsDidFailLoadEvent;
  'did-navigate': WebContentsDidNavigateEvent;
  'page-title-updated': WebContentsPageTitleUpdatedEvent;
  'ipc-message': WebContentsIpcMessageEvent;
  'preload-error': WebContentsPreloadErrorEvent;
  'console-message': WebContentsConsoleMessageEvent;
  'new-window': WebContentsNewWindowEvent;
  'render-process-gone': Event;
  'destroyed': Event;
}

/**
 * Going back and forward. Get it from `webContents.navigationHistory`; you cannot create one
 * yourself.
 */
interface NavigationHistory {
  /** Whether it can go back. */
  canGoBack(): boolean;
  /** Whether it can go forward. */
  canGoForward(): boolean;
  /** Go back one page. Does nothing when it cannot go back. */
  goBack(): void;
  /** Go forward one page. Does nothing when it cannot go forward. */
  goForward(): void;
}

/**
 * A web page: loading, navigation, events. Get it from `webView.webContents`; you cannot create
 * one yourself.
 *
 * ```js
 * const contents = web.webContents;
 * contents.addEventListener('did-fail-load', (e) => {
 *   console.log('Failed to load', e.errorCode, e.validatedURL);
 * });
 * await contents.loadURL('https://example.com/');
 * console.log(contents.getTitle());
 * ```
 */
declare class WebContents extends EventTarget {
  private constructor();

  addEventListener<K extends keyof WebContentsEventMap>(
    type: K,
    callback: ((event: WebContentsEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof WebContentsEventMap>(
    type: K,
    callback: ((event: WebContentsEventMap[K]) => void) | null,
  ): void;

  /**
   * Load an address. The address must include the scheme (`https://`).
   *
   * Fulfills when loading finishes; rejects if it fails, is stopped by `stop()` or is superseded
   * by another navigation. The rejection error has `name` (`'AbortError'` / `'NetworkError'` /
   * `'Error'`), `code` and `domain` (the system's original values).
   *
   * You may also skip awaiting this Promise and only listen to events: a failure does not
   * additionally report an unhandled rejection.
   */
  loadURL(url: string, options?: { baseURLForDataURL?: string }): Promise<void>;
  /**
   * Load a local web page file.
   *
   * A relative path is relative to the app bundle (`'JS/web/help.html'`); an absolute path is used
   * as-is (for example `application.fileSystem.documents + '/pkg/index.html'`).
   * The returned Promise behaves like the one from `loadURL`.
   *
   * Local pages have limitations enforced by `WKWebView`: `<script type="module">` does not run,
   * `fetch` / `XMLHttpRequest` cannot read local files, and uncaught errors from external scripts
   * or async callbacks (`setTimeout`) on `file://` pages are redacted to `'Uncaught Script error.'`
   * with `lineNumber: 0`.
   */
  loadFile(
    filePath: string,
    options?: {
      /** The part of the address after `?`, given as key-value pairs. */
      query?: Record<string, string>;
      /**
       * The part of the address after `?`, given as a string. Used when both this and `query` are
       * given.
       */
      search?: string;
      /** The part of the address after `#`. */
      hash?: string;
    },
  ): Promise<void>;
  /**
   * Run code in the page and fulfill with its result.
   *
   * When the code is a single expression (`'fetch(u).then(r => r.status)'`) and the result is a
   * Promise, it is awaited; when it is several statements, the last value is taken and Promises
   * are not awaited. The result comes back as JSON: dates become strings, and functions and DOM
   * nodes cannot come back. If the page throws an exception, this Promise rejects.
   */
  executeJavaScript(code: string): Promise<any>;
  /**
   * Send the page a message, which the page's preload script receives with
   * `ipcRenderer.on(channel, …)`. Arguments are passed as JSON; including a function throws. If
   * nobody receives it, it is dropped.
   */
  send(channel: string, ...args: unknown[]): void;
  /**
   * The `Session` this page's data is stored in. Pages in the same partition get the same object.
   */
  readonly session: Session;
  /** Request-response messaging: `ipc.handle(channel, fn)`. Every read returns the same object. */
  readonly ipc: WebContentsIPC;
  /** The address of the current page. An empty string if nothing has been loaded yet. */
  getURL(): string;
  /** The page's title. An empty string if there is none. */
  getTitle(): string;
  /** Whether it is still loading. */
  isLoading(): boolean;
  /** Stop the load in progress. */
  stop(): void;
  /** Reload the current address. */
  reload(): void;
  /**
   * Destroy this page and release the memory it uses. Afterwards, every method except
   * `isDestroyed()` and `close()` throws `Object has been destroyed`.
   * The `WebView` itself remains, as an empty view.
   */
  close(): void;
  /** Whether it has been destroyed by `close()`. */
  isDestroyed(): boolean;
  /** Whether the page's process is gone. Becomes `false` again after a reload. */
  isCrashed(): boolean;

  /** Going back and forward. Every read returns the same object. */
  readonly navigationHistory: NavigationHistory;
}

/**
 * A view that displays a web page.
 *
 * ```js
 * const web = new WebView();
 * web.translatesAutoresizingMaskIntoConstraints = false;
 * page.view.addSubview(web);
 * NSLayoutConstraint.activateConstraints([
 *   web.topAnchor.constraintEqualToAnchor(page.view.topAnchor),
 *   web.bottomAnchor.constraintEqualToAnchor(page.view.bottomAnchor),
 *   web.leadingAnchor.constraintEqualToAnchor(page.view.leadingAnchor),
 *   web.trailingAnchor.constraintEqualToAnchor(page.view.trailingAnchor),
 * ]);
 * web.webContents.loadURL('https://example.com/');
 * ```
 *
 * It is an ordinary view: where it goes, how big it is, showing and hiding it, rounded corners
 * are all done the `UIView` way. Everything about the web page belongs to `webContents`.
 *
 * **Keep a reference yourself to a `WebView` not yet added to the UI.** Loading can start early
 * (preloading), but a `WebView` nobody references gets collected, and the page is destroyed with
 * it. Once it is added to the UI you need not worry.
 *
 * For a page not in the UI, the system slows its timers down to once per second, and
 * `visibilityState` is `hidden`. To keep it running normally, add it to the UI and set `isHidden`
 * to `true`.
 */
declare class WebView extends UIView {
  constructor(options?: { webPreferences?: WebPreferences });
  /** The web page inside. Every read returns the same object. */
  readonly webContents: WebContents;
}

/** The names that can be written in the `storages` of `clearStorageData`. Same as Electron. */
type SessionStorageType =
  | 'cookies'
  | 'localstorage'
  | 'indexdb'
  | 'serviceworkers'
  | 'cachestorage'
  | 'filesystem'
  | 'shadercache';

/** A cookie. The fields are the same as Electron's. */
interface Cookie {
  readonly name: string;
  readonly value: string;
  /** The domain it belongs to. One starting with a dot also applies to subdomains. */
  readonly domain: string;
  /** `true` when it is sent only to the `domain` host itself, not to subdomains. */
  readonly hostOnly: boolean;
  readonly path: string;
  /** Only sent with `https` requests. */
  readonly secure: boolean;
  /** Not readable by the page's scripts (`document.cookie`). */
  readonly httpOnly: boolean;
  /** Has no expiration time. Such a cookie is gone after the app restarts. */
  readonly session: boolean;
  /** Expiration time, in seconds since 1970. Absent when `session` is `true`. */
  readonly expirationDate?: number;
  /**
   * Whether it is sent with cross-site requests. Reads give only these three: for a cookie
   * without SameSite, the system reads it back the same as `'no_restriction'`.
   */
  readonly sameSite: 'no_restriction' | 'lax' | 'strict';
}

/** Filter conditions for `cookies.get`. With none given, everything. */
interface CookieFilter {
  /** Only those that requests to this address would carry. */
  url?: string;
  name?: string;
  /** Those for this domain or its subdomains. */
  domain?: string;
  /** Those with exactly this path. */
  path?: string;
  secure?: boolean;
  /** `true` for session cookies only, `false` only for those with an expiration time. */
  session?: boolean;
  httpOnly?: boolean;
}

/** The argument of `cookies.set`. */
interface CookieDetails {
  /** The address this cookie belongs to. Required; must be `http` or `https`. */
  url: string;
  /** Defaults to an empty string. */
  name?: string;
  /** Defaults to an empty string. */
  value?: string;
  /**
   * If given, it applies to this domain and its subdomains; if not, it belongs only to the host of
   * `url`.
   */
  domain?: string;
  /** Defaults to `'/'`. */
  path?: string;
  /** Defaults to `false`. */
  secure?: boolean;
  /** Defaults to `false`. */
  httpOnly?: boolean;
  /** Expiration time, in seconds since 1970. If not given, it is a session cookie. */
  expirationDate?: number;
  sameSite?: 'unspecified' | 'no_restriction' | 'lax' | 'strict';
}

/** The event object for each event name on cookies. */
interface CookiesEventMap {
  'changed': Event;
}

/**
 * The cookies of one partition. Get it from `session.cookies`; you cannot create one yourself.
 *
 * ```js
 * const cookies = session.defaultSession.cookies;
 * await cookies.set({ url: 'https://my.app/', name: 'token', value: 'abc' });
 * const list = await cookies.get({ url: 'https://my.app/' });
 * await cookies.remove('https://my.app/', 'token');
 * ```
 */
interface Cookies extends EventTarget {
  /**
   * `'changed'`: this partition's cookies changed (written by the app, the page or the server all
   * count). The event does **not** say which one: the system does not tell, so call `get` again
   * after receiving it.
   */
  addEventListener<K extends keyof CookiesEventMap>(
    type: K,
    callback: ((event: CookiesEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof CookiesEventMap>(
    type: K,
    callback: ((event: CookiesEventMap[K]) => void) | null,
  ): void;
  /** Read. With no conditions, all cookies in this partition. */
  get(filter?: CookieFilter): Promise<Cookie[]>;
  /** Write one. One with the same name, domain and path is overwritten. */
  set(details: CookieDetails): Promise<void>;
  /** Delete the cookie with this name under this address. Nothing happens if there is none. */
  remove(url: string, name: string): Promise<void>;
}

/**
 * A storage partition: where the page's cookies, `localStorage` and cache are stored.
 *
 * Get it from the global `session` or from `webContents.session`; you cannot create one yourself.
 * The same partition is always the same object.
 */
declare class Session {
  private constructor();
  /** This partition's cookies. Every read returns the same object. */
  readonly cookies: Cookies;
  /**
   * Whether this partition is persisted to disk. A partition without `persist:` is in memory only
   * and returns `false`.
   */
  isPersistent(): boolean;
  /**
   * Clear data. With nothing given, the whole partition is cleared, cache included.
   *
   * `origin` clears only this site's data: the system records it by domain, not distinguishing
   * scheme or port.
   */
  clearStorageData(options?: {
    origin?: string;
    storages?: SessionStorageType[];
  }): Promise<void>;
}

/**
 * The entry point to storage partitions. No web page needs to be created first.
 *
 * ```js
 * // Write the login state before opening the page
 * await session.defaultSession.cookies.set({
 *   url: 'https://my.app/', name: 'token', value: token, httpOnly: true,
 * });
 * // Clear it on logout
 * await session.defaultSession.clearStorageData();
 * ```
 */
declare const session: {
  /** The default one: used by every page that does not set `partition`. */
  readonly defaultSession: Session;
  /** The one for a given partition. Written the same way as `webPreferences.partition`. */
  fromPartition(partition: string): Session;
};
