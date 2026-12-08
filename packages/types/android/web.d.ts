// Web pages: WebView and the webContents inside it, preload scripts and messaging, storage
// partitions and cookies (session).
//
// Shaped after Electron: the view handles placement, and webContents handles loading, navigation
// and messaging. Method and event names are taken from Electron's webContents and session.
//
// A web page exists only while the WebView is attached to an activity: while free, actions (loading,
// running scripts, sending) throw an `InvalidStateError` `DOMException` on the spot, and readers
// give the "nothing loaded" values. After `close()`, or after the activity is destroyed, the page
// cannot be used again.

// ---- Event classes ----

interface WebContentsWillNavigateEventInit extends EventInit {
  url?: string;
  isMainFrame?: boolean;
  hasGesture?: boolean;
}

/**
 * `will-navigate`: the page itself is about to go to another address and has not started yet.
 * Dispatched synchronously; `preventDefault()` keeps the page where it is. Not dispatched for
 * `loadURL()`, `loadFile()`, `reload()`, going back or forward, or navigations in an `<iframe>`.
 *
 * ```js
 * contents.addEventListener('will-navigate', (e) => {
 *   if (!e.url.startsWith('https://my.app/')) e.preventDefault();
 * });
 * ```
 */
declare class WebContentsWillNavigateEvent extends Event {
  constructor(type: string, init?: WebContentsWillNavigateEventInit);
  /** The address it is going to. */
  readonly url: string;
  /** Always `true`: navigations inside an `<iframe>` do not dispatch this event. */
  readonly isMainFrame: boolean;
  /** Whether the user's tap started it. */
  readonly hasGesture: boolean;
}

interface WebContentsDidNavigateEventInit extends EventInit {
  url?: string;
  httpResponseCode?: number | null;
}

/** `did-navigate`: the page switched to a new document. */
declare class WebContentsDidNavigateEvent extends Event {
  constructor(type: string, init?: WebContentsDidNavigateEventInit);
  /** The new address. */
  readonly url: string;
  /**
   * The HTTP status code when the server answered 400 or above; `null` otherwise (the system does
   * not report successful status codes) and for pages that are not HTTP.
   */
  readonly httpResponseCode: number | null;
}

interface WebContentsDidFailLoadEventInit extends EventInit {
  errorCode?: number;
  errorDescription?: string;
  validatedURL?: string;
  isMainFrame?: boolean;
}

/** `did-fail-load`: the page failed to load. */
declare class WebContentsDidFailLoadEvent extends Event {
  constructor(type: string, init?: WebContentsDidFailLoadEventInit);
  /** One of Android's `WebViewClient.ERROR_*` codes, for example `-2` when the host cannot be resolved. */
  readonly errorCode: number;
  /** A description of the error from the system. Use it for logging, not for decisions. */
  readonly errorDescription: string;
  /** The address that failed to load. */
  readonly validatedURL: string;
  /** Always `true`: failures in subframes are not reported here. */
  readonly isMainFrame: boolean;
}

interface WebContentsPageTitleUpdatedEventInit extends EventInit {
  title?: string;
}

/** `page-title-updated`. */
declare class WebContentsPageTitleUpdatedEvent extends Event {
  constructor(type: string, init?: WebContentsPageTitleUpdatedEventInit);
  /** The new title. */
  readonly title: string;
}

interface WebContentsConsoleMessageEventInit extends EventInit {
  level?: 'info' | 'warning' | 'error' | 'debug';
  message?: string;
  lineNumber?: number;
  sourceId?: string;
}

/** `console-message`: the page called a `console` method, or an exception went uncaught. */
declare class WebContentsConsoleMessageEvent extends Event {
  constructor(type: string, init?: WebContentsConsoleMessageEventInit);
  /** `'error'` includes uncaught exceptions. The system reports `console.debug` as `'info'`. */
  readonly level: 'info' | 'warning' | 'error' | 'debug';
  /** The arguments joined with spaces. */
  readonly message: string;
  /** The line it was called on. */
  readonly lineNumber: number;
  /** The script file or page address it was called from. */
  readonly sourceId: string;
}

interface WebContentsIpcMessageEventInit extends EventInit {
  channel?: string;
  args?: unknown[];
}

/**
 * `ipc-message`: the page's preload script called `ipcRenderer.send(channel, ...args)`. Any script
 * in the page can send such messages; treat them as untrusted input.
 */
declare class WebContentsIpcMessageEvent extends Event {
  constructor(type: string, init?: WebContentsIpcMessageEventInit);
  /** The channel name. */
  readonly channel: string;
  /** The arguments after the channel name, passed as JSON. */
  readonly args: unknown[];
}

interface WebContentsPreloadErrorEventInit extends EventInit {
  preloadPath?: string;
  error: Error;
}

/** `preload-error`: the preload script threw while running. */
declare class WebContentsPreloadErrorEvent extends Event {
  constructor(type: string, init: WebContentsPreloadErrorEventInit);
  /** The path given in `webPreferences.preload`. */
  readonly preloadPath: string;
  /** What was thrown; `message` is `String(error)` on the page side. */
  readonly error: Error;
}

interface WebContentsRenderProcessGoneEventInit extends EventInit {
  reason?: 'crashed' | 'killed';
}

/**
 * `render-process-gone`: the page's process is gone, and this page can no longer be used; create a
 * new `WebView`.
 */
declare class WebContentsRenderProcessGoneEvent extends Event {
  constructor(type: string, init?: WebContentsRenderProcessGoneEventInit);
  /** `'crashed'` when it crashed, `'killed'` when the system ended it to reclaim memory. */
  readonly reason: 'crashed' | 'killed';
}

// ---- Messaging and history ----

/** The first argument passed to an `ipc.handle` handler. */
interface WebContentsIpcInvokeEvent {
  /** The page that sent the request. */
  sender: WebContents;
}

/**
 * Request-response messaging, from `webContents.ipc`. One-way messages from the page come as the
 * `ipc-message` event.
 *
 * ```js
 * contents.ipc.handle('get-user', async (event, id) => ({ id, name: 'Alice' }));
 * // In the preload script: const user = await ipcRenderer.invoke('get-user', 7)
 * ```
 */
interface WebContentsIPC {
  /**
   * Registers the handler for a channel. What it returns (or its Promise fulfills with) is the
   * result of `ipcRenderer.invoke` in the page, passed as JSON; if it throws, the page side rejects.
   * Throws an `Error` when the channel already has a handler, and a `TypeError` when `listener` is
   * not a function.
   */
  handle(channel: string, listener: (event: WebContentsIpcInvokeEvent, ...args: any[]) => unknown): void;
  /** Removes a channel's handler. Not an error if there is none. */
  removeHandler(channel: string): void;
}

/** One page in the back-forward list. */
interface NavigationEntry {
  readonly url: string;
  readonly title: string;
}

/** Going back and forward, from `webContents.navigationHistory`. */
interface NavigationHistory {
  /** `false` while the view is free. */
  canGoBack(): boolean;
  /** `false` while the view is free. */
  canGoForward(): boolean;
  /** Does nothing when it cannot go back. Throws an `InvalidStateError` `DOMException` while free. */
  goBack(): void;
  /** Does nothing when it cannot go forward. Throws an `InvalidStateError` `DOMException` while free. */
  goForward(): void;
  /** Whether it can go `offset` pages (negative is back). `false` while free. */
  canGoToOffset(offset: number): boolean;
  /**
   * Goes `offset` pages (negative is back). Throws a `RangeError` when it cannot, and an
   * `InvalidStateError` `DOMException` while free.
   */
  goToOffset(offset: number): void;
  /**
   * Goes to the page at `index`, counted from 0. Throws a `RangeError` when there is none, and an
   * `InvalidStateError` `DOMException` while free.
   */
  goToIndex(index: number): void;
  /** The index of the current page, from 0. `null` while free or before anything is loaded. */
  getActiveIndex(): number | null;
  /** How many pages the list holds. `0` while free. */
  length(): number;
  /** The page at `index`, or `null` when there is none. */
  getEntryAtIndex(index: number): NavigationEntry | null;
  /** Every page, oldest first. A new array each time. */
  getAllEntries(): NavigationEntry[];
  /**
   * Empties the list except for the current page. Throws an `InvalidStateError` `DOMException`
   * while free.
   */
  clear(): void;
}

interface FoundInPageEventInit extends EventInit {
  requestId: number;
  activeMatchOrdinal?: number;
  matches?: number;
  finalUpdate?: boolean;
}

/** A result of `findInPage()`. Several may come for one request; the last has `finalUpdate`. */
declare class FoundInPageEvent extends Event {
  /** `init.requestId` is required, otherwise `TypeError`. */
  constructor(type: string, init: FoundInPageEventInit);
  /** What `findInPage()` returned for this request. */
  readonly requestId: number;
  /** Which match is selected, from 1; `0` when there is none. */
  readonly activeMatchOrdinal: number;
  /** How many matches there are. */
  readonly matches: number;
  /** Counting has finished: `matches` is final. */
  readonly finalUpdate: boolean;
}

/** `loadURL()`'s options. */
interface LoadURLOptions {
  /**
   * Request headers, one `'Name: value'` per line (separated by `'\n'`). Not with `postData`.
   */
  extraHeaders?: string;
  /** Sent as the `Referer` header. Not with `postData`. */
  httpReferrer?: string;
  /**
   * Sends a POST with these bytes, joined in order, as a form
   * (`application/x-www-form-urlencoded`). Only `'rawData'` items; `'file'` throws a
   * `NotSupportedError` `DOMException`, and so does giving `extraHeaders` or `httpReferrer` too.
   */
  postData?: readonly { type: 'rawData'; bytes: ArrayBuffer | ArrayBufferView }[];
  /**
   * Only for a `data:` address: the address relative paths in the page resolve against, and its
   * `document.baseURI`; `getURL()` reads it afterward. Must be absolute, otherwise a `TypeError`.
   * End a directory with `/`.
   */
  baseURLForDataURL?: string;
}

// ---- WebContents ----

/** The event object for each event name on `webContents`. */
interface WebContentsEventMap {
  /** The page is about to navigate by itself (dispatched synchronously, cancelable). */
  'will-navigate': WebContentsWillNavigateEvent;
  'did-start-loading': Event;
  'did-navigate': WebContentsDidNavigateEvent;
  'did-finish-load': Event;
  'did-fail-load': WebContentsDidFailLoadEvent;
  /** Loading stopped: finished, failed or stopped. */
  'did-stop-loading': Event;
  'page-title-updated': WebContentsPageTitleUpdatedEvent;
  'console-message': WebContentsConsoleMessageEvent;
  /** The preload script sent a one-way message. */
  'ipc-message': WebContentsIpcMessageEvent;
  /** The preload script threw. */
  'preload-error': WebContentsPreloadErrorEvent;
  /** The page's process is gone. */
  'render-process-gone': WebContentsRenderProcessGoneEvent;
  /** The page was destroyed by `close()` or with its activity. */
  'destroyed': Event;
  /** A result of `findInPage()`. Dispatched on the next turn. */
  'found-in-page': FoundInPageEvent;
}

/**
 * A web page: loading, navigation, messaging. Get it from `webView.webContents`; JS cannot `new` it.
 *
 * After it is destroyed (`close()`, or its activity destroyed), everything except `isDestroyed()`,
 * `isCrashed()` and `close()` throws an `InvalidStateError` `DOMException`.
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
  /**
   * Loads an address, which must include the scheme. Fulfills when loading finishes; rejects with a
   * `TypeError` for an invalid address, a `NetworkError` `DOMException` when loading fails (the
   * system's `WebResourceError` is its `cause`), and an `AbortError` `DOMException` when superseded
   * by another load, stopped, closed, or destroyed with its activity. A failure is not reported as
   * an unhandled rejection, so listening only to events is fine.
   */
  loadURL(url: string, options?: LoadURLOptions | null): Promise<void>;
  /**
   * Loads a local page file. A relative path is relative to the project's `assets/`; an absolute
   * path is a file on disk. The Promise behaves like `loadURL()`'s.
   */
  loadFile(
    filePath: string,
    options?: {
      /** The part after `?`, as key-value pairs. */
      query?: Record<string, string>;
      /** The part after `?`, as a string. Wins when `query` is given too. */
      search?: string;
      /** The part after `#`. */
      hash?: string;
    },
  ): Promise<void>;
  /**
   * Runs code in the page and fulfills with its result, brought back as JSON. A single expression
   * may use `await`, and a Promise result is awaited; with several statements the last value is
   * taken and not awaited. Rejects when the page throws, when the result cannot come back (a
   * function, a DOM node), and with an `AbortError` `DOMException` when the page navigates away or
   * is closed first.
   */
  executeJavaScript(code: string): Promise<any>;
  /**
   * Sends the page a message, received in the preload script with `ipcRenderer.on(channel, …)`.
   * Arguments are passed as JSON; a value that cannot be passed throws a `DataCloneError`
   * `DOMException`. Dropped if nobody receives it.
   */
  send(channel: string, ...args: unknown[]): void;
  /** The storage partition of this page's data. Pages in the same partition get the same object. */
  readonly session: Session;
  /** Request-response messaging. Every read gives the same object. */
  readonly ipc: WebContentsIPC;
  /** Going back and forward. Every read gives the same object. */
  readonly navigationHistory: NavigationHistory;
  /** Stops the load in progress. */
  stop(): void;
  /** Reloads the current address. */
  reload(): void;
  /** The current address; `''` while the view is free or nothing is loaded. */
  getURL(): string;
  /** The page's title; `''` while the view is free or there is none. */
  getTitle(): string;
  /** `false` while the view is free. */
  isLoading(): boolean;
  /** Whether the page's process is gone (`render-process-gone`). */
  isCrashed(): boolean;
  /** Whether it was destroyed. */
  isDestroyed(): boolean;
  /**
   * Finds `text` in the page, ignoring case, and highlights the matches. Returns this request's id;
   * the results come as `found-in-page`. `findNext: true` moves to the next match of the same text
   * (`forward: false` to the previous one). `matchCase: true` throws a `NotSupportedError`
   * `DOMException` (Android cannot); an empty `text` throws a `TypeError`. Throws an
   * `InvalidStateError` `DOMException` while the view is free.
   */
  findInPage(text: string, options?: { forward?: boolean; findNext?: boolean; matchCase?: boolean } | null): number;
  /**
   * Ends finding and clears the highlight. Only `'clearSelection'`: the other two throw a
   * `NotSupportedError` `DOMException` (Android cannot keep or activate the selection).
   */
  stopFindInPage(action: 'clearSelection' | 'keepSelection' | 'activateSelection'): void;
  /**
   * Sets the User-Agent the page and its requests use from the next load on. `''` goes back to the
   * system's. Works while the view is free too.
   */
  setUserAgent(userAgent: string): void;
  /** The User-Agent in use: the one set, or the system's. */
  getUserAgent(): string;
  /**
   * Destroys the page: stops loading and clears it, then dispatches `destroyed`. The `WebView` stays
   * where it is. Does nothing when already destroyed.
   */
  close(): void;

  addEventListener<K extends keyof WebContentsEventMap>(
    type: K,
    callback: ((event: WebContentsEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof WebContentsEventMap>(
    type: K,
    callback: ((event: WebContentsEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

// ---- WebView ----

/** Set at `new WebView({ webPreferences })` and never changed afterward. */
interface WebPreferences {
  /**
   * Which partition the page's data (cookies, `localStorage`, cache) lives in: omitted, `''` or
   * `'persist:'` for the default one, `'persist:name'` for a named one. Android has no in-memory
   * partitions: a name without `persist:` throws a `NotSupportedError` `DOMException`, as does a
   * named partition on a phone whose Android System WebView is too old.
   */
  partition?: string;
  /**
   * The preload script's path: relative to the project's `assets/`, or absolute. It runs before
   * the page's own scripts, in the main document only, with two names: `ipcRenderer` (messaging
   * with the app) and `contextBridge` (exposing things on the page's `window`). `new WebView`
   * throws a `TypeError` when it is empty or cannot be read, a `SyntaxError` when it does not parse,
   * and a `NotSupportedError` `DOMException` when the phone's Android System WebView is too old.
   */
  preload?: string;
  /** Whether the page's own scripts run. Defaults to `true`. */
  javascript?: boolean;
}

/**
 * A view that shows a web page. Everything about the page is on `webContents`.
 *
 * ```js
 * const web = new WebView();
 * web.layout = { width: 'matchParent', height: 'matchParent' };
 * activity.contentView = web;
 * await web.webContents.loadURL('https://example.com/');
 * ```
 */
declare class WebView extends View {
  /** The one view that takes an argument: `webPreferences` cannot be changed afterward. */
  constructor(options?: { webPreferences?: WebPreferences });
  /** The web page inside. Every read gives the same object. */
  readonly webContents: WebContents;
  /**
   * Whether every web page in this App can be inspected from a computer (Chrome's
   * `chrome://inspect`). One switch for the whole process. Defaults to `false`; reads back what was
   * written.
   */
  static webContentsDebuggingEnabled: boolean;
}

// ---- Storage partitions and cookies ----

/** The names `clearStorageData`'s `storages` takes. */
type SessionStorageType =
  | 'cookies'
  | 'localstorage'
  | 'indexdb'
  | 'serviceworkers'
  | 'cachestorage'
  | 'filesystem'
  | 'shadercache';

/** A cookie. The fields are Electron's. */
interface Cookie {
  name: string;
  value: string;
  /** The domain it belongs to. One starting with a dot also applies to subdomains. */
  domain: string;
  /** `true` when it is sent only to the `domain` host itself, not to subdomains. */
  hostOnly: boolean;
  path: string;
  /** Only sent with `https` requests. */
  secure: boolean;
  /** Not readable by the page's scripts (`document.cookie`). */
  httpOnly: boolean;
  /** Has no expiration time. */
  session: boolean;
  /** Expiration time, in seconds since 1970. Absent when `session` is `true`. */
  expirationDate?: number;
  /** Whether it is sent with cross-site requests. */
  sameSite: 'no_restriction' | 'lax' | 'strict';
}

/** Filter conditions for `cookies.get`. */
interface CookieFilter {
  /** Required: Android reads cookies by address only. Those that requests to this address carry. */
  url: string;
  name?: string;
  /** Those for this domain or its subdomains. */
  domain?: string;
  /** Those with exactly this path. */
  path?: string;
  secure?: boolean;
  /** `true` for session cookies only, `false` for those with an expiration time only. */
  session?: boolean;
  httpOnly?: boolean;
}

/** The argument of `cookies.set`. */
interface CookieDetails {
  /** The address the cookie belongs to. Required; must be `http` or `https`. */
  url: string;
  /** Defaults to `''`. */
  name?: string;
  /** Defaults to `''`. */
  value?: string;
  /** Given, it applies to this domain and its subdomains; omitted, only to the host of `url`. */
  domain?: string;
  /** Defaults to `'/'`. */
  path?: string;
  /** Defaults to `false`. */
  secure?: boolean;
  /** Defaults to `false`. */
  httpOnly?: boolean;
  /** Expiration time, in seconds since 1970. Omitted, it is a session cookie. */
  expirationDate?: number;
  /** `'unspecified'` and `'no_restriction'` write no SameSite attribute. */
  sameSite?: 'unspecified' | 'no_restriction' | 'lax' | 'strict';
}

/**
 * The cookies of one partition, from `session.cookies`. The system does not report changes, so no
 * event is dispatched; read again with `get`.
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
   * Reads the cookies requests to `filter.url` carry, narrowed by the other conditions. Rejects with
   * a `TypeError` for an address that is not `http` or `https`, and a `NotSupportedError`
   * `DOMException` without `url` or when the phone's Android System WebView is too old.
   */
  get(filter: CookieFilter): Promise<Cookie[]>;
  /**
   * Writes one; one with the same name, domain and path is overwritten. Rejects with a `TypeError`
   * for a bad address, `expirationDate` or `sameSite`, or if the system rejects the cookie.
   */
  set(details: CookieDetails): Promise<void>;
  /** Removes the cookie with this name under this address. Nothing happens if there is none. */
  remove(url: string, name: string): Promise<void>;
}

/**
 * A storage partition: where pages keep cookies, `localStorage` and cache. Get it from the global
 * `session` or from `webContents.session`; JS cannot `new` it. The same partition is always the
 * same object.
 */
declare class Session {
  private constructor();
  /** This partition's cookies. Every read gives the same object. */
  readonly cookies: Cookies;
  /** Always `true`: partitions on Android are all stored on disk. */
  isPersistent(): boolean;
  /**
   * Clears data. With nothing given, cookies, cache and the data pages store are all cleared.
   * `storages` clears only those kinds: without `origin`, any web-storage kind other than
   * `'cookies'` and `'shadercache'` clears them all together. `origin` clears only that site's;
   * giving `origin` together with `'localstorage'` rejects with a `NotSupportedError` `DOMException`
   * (omit `storages` to clear a site's `localStorage` along with its cookies and cache). Rejects
   * with a `TypeError` for a misspelled storage name or an invalid origin.
   */
  clearStorageData(options?: { origin?: string; storages?: readonly SessionStorageType[] }): Promise<void>;
  /** Clears the HTTP cache. */
  clearCache(): Promise<void>;
}

/**
 * The entry point to storage partitions. No web page needs to exist first.
 *
 * ```js
 * await session.defaultSession.cookies.set({
 *   url: 'https://my.app/', name: 'token', value: token, httpOnly: true,
 * });
 * ```
 */
declare const session: {
  /** The default partition: used by every page that does not set `partition`. */
  readonly defaultSession: Session;
  /**
   * The partition with this name, written like `webPreferences.partition`. Throws a
   * `NotSupportedError` `DOMException` for a name without `persist:`.
   */
  fromPartition(partition: string): Session;
};
