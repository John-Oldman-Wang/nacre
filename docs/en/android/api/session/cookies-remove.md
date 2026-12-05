---
type: reference
native: "android.webkit.CookieManager#setCookie"
---

# `Session`: `cookies.remove()` method

The **`cookies.remove()`** method deletes the cookie with a given name, among those in this partition that a request sent to a given URL would carry.

## Syntax

```
cookies.remove(url, name)
```

### Parameters

**`url`**

An `http` or `https` URL, converted with `String()`. What is deleted are the cookies a request sent to this URL would carry: those that belong only to this host, and those written on its parent domain (such as ones whose `domain` is `.example.com`), both count.

**`name`**

The cookie's name, converted with `String()`.

### Return value

A `Promise` that fulfills with `undefined` after the deletion. When no cookie matches, it does nothing and fulfills all the same.

Cookies of the same name for other URLs are not affected: deleting `token` under `https://a.example.com/` leaves a `token` that belongs only to `other.example.org` in place.

### Exceptions

None are thrown on the spot; the `Promise` is rejected:

**`TypeError`**

- `url` is not a valid URL: `cookies.remove: the url is invalid`.
- `url` is not `http` or `https`: `cookies.remove: the url must be http or https`.

**`DOMException`**

The Android System WebView on the phone is too old: `name` is `NotSupportedError`, `cookies.remove: reading cookies needs a newer Android System WebView (GET_COOKIE_INFO)`.

## Examples

```js
const cookies = session.defaultSession.cookies;
await cookies.set({ url: 'https://a.example.com/', name: 'token', value: '1' });
await cookies.set({ url: 'https://a.example.com/', name: 'token', value: '2', domain: 'example.com' });
await cookies.remove('https://a.example.com/', 'token');
console.log((await cookies.get({ url: 'https://a.example.com/', name: 'token' })).length);
```

**Result**: The console prints `0`. Both `token` cookies, the one that belongs only to `a.example.com` and the one that belongs to `.example.com`, are deleted.

## Corresponding Android API

The system has no interface for deleting one cookie. The runtime first reads those of the same name under this URL with `CookieManagerCompat.getCookieInfo()`, then overwrites each, by its original domain and path, with an already expired one using `CookieManager.setCookie()`. The style follows Electron's `cookies.remove()`.

## See also

- [`cookies.set()`](cookies-set.md)
- [`clearStorageData()`](clearstoragedata.md): clear a whole partition or a site at once
