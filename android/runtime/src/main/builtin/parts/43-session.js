// Web pages, part three: storage partitions and cookies. The native side is SessionDomain.kt.
//
// Shaped like iOS (which follows Electron): the global session (defaultSession, fromPartition),
// Session (cookies, isPersistent, clearCache, clearStorageData), Cookies (get, set, remove). Three
// things Android cannot do: cookies can only be read by URL (get must be given filter.url); there is no
// changed event; there are no memory-only partitions. When the phone's WebView lacks one of the
// capabilities used, it throws NotSupportedError on the spot (methods returning a Promise reject).
//
// This file runs before 43-web.js: the WebView's partition (partitionKey) and webContents.session
// (sessionFor) are handed over from here.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    DOMException,
    EventTarget,
    define,
    defineNativeClass,
    describeValue,
    nativeCallAsync,
    nativeClassCallObject,
    nativeClassCallValue,
    nativeOnly,
    toText,
  } = ctx;

  const kCreate = Symbol('create');

  // Ask once which capabilities the phone's WebView has
  let supportCache = null;
  const support = () => {
    if (supportCache === null) supportCache = nativeClassCallValue('Session', 'supports', []);
    return supportCache;
  };
  const notSupported = (message) => new DOMException(message, 'NotSupportedError');

  // Partition names: '', 'persist:' (both are the default one), 'persist:name'. Those without
  // persist: live only in memory, which Android does not have
  function partitionKey(partition, what) {
    let key = toText(partition);
    if (key === 'persist:') key = '';
    if (key === '') return key;
    if (!key.startsWith('persist:')) {
      throw notSupported(what + ": in-memory partitions are not supported on Android; use 'persist:<name>'");
    }
    if (!support().multiProfile) {
      throw notSupported(what + ': partitions need a newer Android System WebView (MULTI_PROFILE)');
    }
    return key;
  }

  // The same partition is always the same Session object (as in Electron and iOS), kept until the
  // process ends
  const sessionCache = new Map();   // partition name -> Session
  function sessionFor(partition, what) {
    const key = partitionKey(partition, what);
    let found = sessionCache.get(key);
    if (found === undefined) {
      found = nativeClassCallObject('Session', 'fromPartition', [key]);
      sessionCache.set(key, found);
    }
    return found;
  }

  // Split an http / https URL into the parts needed to filter cookies. Other schemes are not
  // recognized. As on iOS
  function cookieURL(text, what) {
    let url;
    try {
      url = new globalThis.URL(text);
    } catch {
      throw new TypeError(what + ': the url is invalid');
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new TypeError(what + ': the url must be http or https');
    }
    return { href: url.href, host: url.hostname, path: url.pathname || '/', secure: url.protocol === 'https:' };
  }
  const withoutDot = (domain) => (domain[0] === '.' ? domain.slice(1) : domain);

  // One entry from the system, in Set-Cookie syntax ("name=value; domain=…; path=/; …"). Split into
  // the same fields, in the same order, as on iOS. Without a domain attribute, or with a domain
  // that does not start with a dot, it belongs to that one host only
  function parseCookie(text, host) {
    const parts = String(text).split(';').map((p) => p.trim()).filter((p) => p !== '');
    const head = parts.shift() || '';
    const eq = head.indexOf('=');
    const attrs = new Map();
    for (const part of parts) {
      const at = part.indexOf('=');
      const key = (at < 0 ? part : part.slice(0, at)).trim().toLowerCase();
      attrs.set(key, at < 0 ? '' : part.slice(at + 1).trim());
    }
    const domainAttr = attrs.get('domain');
    const hostOnly = domainAttr === undefined || domainAttr === '' || domainAttr[0] !== '.';
    let expires;
    if (attrs.has('max-age')) {
      const age = Number(attrs.get('max-age'));
      if (Number.isFinite(age)) expires = Math.floor(Date.now() / 1000) + age;
    } else if (attrs.has('expires')) {
      const at = Date.parse(attrs.get('expires'));
      if (Number.isFinite(at)) expires = Math.floor(at / 1000);
    }
    const sameSite = (attrs.get('samesite') || '').toLowerCase();
    const cookie = {
      name: eq < 0 ? '' : head.slice(0, eq),
      value: eq < 0 ? head : head.slice(eq + 1),
      domain: domainAttr === undefined || domainAttr === '' ? host : domainAttr,
      hostOnly,
      path: attrs.get('path') || '/',
      secure: attrs.has('secure'),
      httpOnly: attrs.has('httponly'),
      session: expires === undefined,
    };
    if (expires !== undefined) cookie.expirationDate = expires;
    cookie.sameSite = sameSite === 'strict' || sameSite === 'lax' ? sameSite : 'no_restriction';
    return cookie;
  }

  const SAME_SITE_VALUES = ['unspecified', 'no_restriction', 'lax', 'strict'];
  const STORAGES = ['cookies', 'localstorage', 'indexdb', 'serviceworkers', 'cachestorage', 'filesystem', 'shadercache'];
  const sessionCookies = new WeakMap();   // Session -> Cookies
  const cookiesOwner = new WeakMap();     // Cookies -> Session

  async function readCookies(owner, url, what) {
    if (!support().cookieInfo) throw notSupported(what + ': reading cookies needs a newer Android System WebView (GET_COOKIE_INFO)');
    const list = await nativeCallAsync(owner, 'cookiesGet', [url.href]);
    return list.map((text) => parseCookie(text, url.host));
  }

  // Write an already expired one to overwrite it (only one with the same name, domain and path
  // is overwritten)
  async function expireCookie(owner, url, cookie) {
    let text = cookie.name + '=; Path=' + cookie.path + '; Expires=Thu, 01 Jan 1970 00:00:00 GMT';
    if (!cookie.hostOnly) text += '; Domain=' + cookie.domain;
    if (cookie.secure) text += '; Secure';
    const target = cookie.secure ? url.href.replace(/^http:/, 'https:') : url.href;
    await nativeCallAsync(owner, 'cookiesSet', [target, text]);
  }

  // ses.cookies. As on iOS, but Android can only read by URL and has no changed event (the system
  // does not notify): listening to changed does not throw, it is treated as a custom event
  class Cookies extends EventTarget {
    constructor(token, owner) {
      if (token !== kCreate) throw new TypeError('Illegal constructor: Cookies is created by the system, not by new');
      super();
      cookiesOwner.set(this, owner);
    }
    async get(filter) {
      const f = filter == null ? {} : filter;
      const urlText = f.url === undefined ? '' : toText(f.url);
      if (urlText === '') throw notSupported('cookies.get: Android reads cookies by url only; pass filter.url');
      const url = cookieURL(urlText, 'cookies.get');
      const all = await readCookies(cookiesOwner.get(this), url, 'cookies.get');
      return all.filter((cookie) => {
        if (f.name !== undefined && cookie.name !== toText(f.name)) return false;
        if (f.domain !== undefined) {
          const want = withoutDot(toText(f.domain));
          const have = withoutDot(cookie.domain);
          if (have !== want && !have.endsWith('.' + want)) return false;
        }
        if (f.path !== undefined && cookie.path !== toText(f.path)) return false;
        if (f.secure !== undefined && cookie.secure !== Boolean(f.secure)) return false;
        if (f.session !== undefined && cookie.session !== Boolean(f.session)) return false;
        if (f.httpOnly !== undefined && cookie.httpOnly !== Boolean(f.httpOnly)) return false;
        return true;
      });
    }
    // Write one. url is required; one with the same name, domain and path is overwritten. Without
    // expirationDate it is a session cookie
    async set(details) {
      if (details == null || typeof details !== 'object') {
        throw new TypeError('cookies.set needs a details object, got ' + describeValue(details));
      }
      const url = cookieURL(toText(details.url), 'cookies.set');
      const path = details.path !== undefined && toText(details.path) !== '' ? toText(details.path) : '/';
      let text = toText(details.name) + '=' + toText(details.value) + '; Path=' + path;
      if (details.domain !== undefined && toText(details.domain) !== '') {
        const domain = toText(details.domain);
        text += '; Domain=' + (domain[0] === '.' ? domain : '.' + domain);
      }
      if (Boolean(details.secure)) text += '; Secure';
      if (Boolean(details.httpOnly)) text += '; HttpOnly';
      if (details.expirationDate !== undefined) {
        const seconds = Number(details.expirationDate);
        if (!Number.isFinite(seconds)) {
          throw new TypeError('expirationDate must be a finite number, got ' + describeValue(details.expirationDate));
        }
        text += '; Expires=' + new Date(seconds * 1000).toUTCString();
      }
      if (details.sameSite !== undefined) {
        const sameSite = toText(details.sameSite);
        if (!SAME_SITE_VALUES.includes(sameSite)) {
          throw new TypeError('sameSite has no value "' + sameSite + '"; expected one of: ' + SAME_SITE_VALUES.join(' / '));
        }
        // The other two, as on iOS, mean "do not write this attribute"
        if (sameSite === 'lax') text += '; SameSite=Lax';
        if (sameSite === 'strict') text += '; SameSite=Strict';
      }
      const ok = await nativeCallAsync(cookiesOwner.get(this), 'cookiesSet', [url.href, text]);
      if (ok !== true) throw new TypeError('cookies.set: these details do not make a valid cookie');
    }
    // Remove the cookie with this name under this URL. Nothing happens if there is none
    async remove(url, name) {
      const target = cookieURL(toText(url), 'cookies.remove');
      const wanted = toText(name);
      const owner = cookiesOwner.get(this);
      const doomed = (await readCookies(owner, target, 'cookies.remove')).filter((c) => c.name === wanted);
      for (const cookie of doomed) await expireCookie(owner, target, cookie);
    }
  }

  class Session {
    constructor() { nativeOnly(new.target); }

    // This partition's cookies. Each read is the same object
    get cookies() {
      let jar = sessionCookies.get(this);
      if (jar === undefined) {
        jar = new Cookies(kCreate, this);
        sessionCookies.set(this, jar);
      }
      return jar;
    }
    // Partitions on Android are all persisted to disk
    isPersistent() { return true; }
    // Clears the HTTP cache (memory and disk), through this partition; Android may share the cache
    // across partitions. Cookies and data stored by web pages stay
    clearCache() { return nativeCallAsync(this, 'clearCache', []).then(() => undefined); }
    // Clear data. With nothing given: cookies, cache and data stored by web pages are all cleared.
    //   storages  clear only these kinds. Without origin, writing any web-storage kind
    //             (localstorage, indexdb…) clears all of them; with origin, per-origin deletion
    //             cannot clear localstorage without wiping the whole site (cookies and cache),
    //             so origin + 'localstorage' rejects with NotSupportedError
    //   origin    clear only this site's
    async clearStorageData(options) {
      const o = options == null ? {} : options;
      let storages = null;
      if (o.storages !== undefined) {
        if (o.storages === null || typeof o.storages === 'string' || typeof o.storages[Symbol.iterator] !== 'function') {
          throw new TypeError('clearStorageData: storages must be an array, got ' + describeValue(o.storages));
        }
        storages = Array.from(o.storages, (item) => toText(item));
        for (const name of storages) {
          if (!STORAGES.includes(name)) {
            throw new TypeError('clearStorageData: storages has no value "' + name + '"; expected one of: ' +
                                STORAGES.join(' / '));
          }
        }
      }
      let hostname = null;
      let host = null;
      if (o.origin !== undefined) {
        let url;
        try { url = new globalThis.URL(toText(o.origin)); } catch { url = null; }
        hostname = url === null ? '' : url.hostname;
        if (hostname === '') throw new TypeError('clearStorageData: the origin is invalid');
        host = url.host;
      }
      if (hostname !== null && storages !== null && storages.includes('localstorage')) {
        throw notSupported(
          'clearStorageData: clearing localStorage by origin is not supported on Android; ' +
          'omit storages to clear all site data',
        );
      }
      if (storages === null) {
        if (!support().deleteBrowsingData) {
          throw notSupported('clearStorageData: clearing everything needs a newer Android System WebView (DELETE_BROWSING_DATA)');
        }
        await nativeCallAsync(this, 'clearAll', [hostname]);
        return;
      }
      if (storages.includes('cookies')) {
        if (hostname === null) {
          await nativeCallAsync(this, 'cookiesRemoveAll', []);
        } else {
          // The ones requests to this host carry (this host's, and those set on a parent domain)
          for (const scheme of ['https://', 'http://']) {
            const url = cookieURL(scheme + hostname + '/', 'clearStorageData');
            for (const cookie of await readCookies(this, url, 'clearStorageData')) await expireCookie(this, url, cookie);
          }
        }
      }
      if (storages.some((name) => name !== 'cookies' && name !== 'shadercache')) {
        await nativeCallAsync(this, 'clearWebStorage', [host]);
      }
    }
  }
  defineNativeClass('Session', Session);

  // The global session. A global object, same as on iOS
  define(globalThis, 'session', Object.freeze({
    // The default one: used by every page that does not specify partition
    get defaultSession() { return sessionFor('', 'session.defaultSession'); },
    // The one for a given partition. Written the same way as webPreferences.partition
    fromPartition(partition) { return sessionFor(partition, 'session.fromPartition'); },
  }));


  Object.assign(ctx, { partitionKey, sessionFor });
})
