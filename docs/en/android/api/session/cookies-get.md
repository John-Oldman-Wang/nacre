---
type: reference
native: "androidx.webkit.CookieManagerCompat#getCookieInfo"
---

# `Session`: `cookies.get()` method

The **`cookies.get()`** method reads the cookies in this partition that a request sent to a given URL would carry, and can filter them further by name, domain, and other conditions.

## Syntax

```
cookies.get(filter)
```

### Parameters

**`filter`**

An object:

| Key | Required | Description |
| --- | --- | --- |
| `url` | Yes | An `http` or `https` URL. What is read are the cookies a request sent to this URL would carry: those whose domain and path match; an `http` URL can't read `secure` ones |
| `name` | No | Only the ones with this name |
| `domain` | No | Only the ones that belong to this domain or its subdomains. A leading `.` makes no difference |
| `path` | No | Only the ones whose path is exactly this |
| `secure` | No | `true` returns only `secure` ones, `false` returns only the ones that aren't |
| `session` | No | `true` returns only those with no expiration time, `false` returns only those that have one |
| `httpOnly` | No | `true` returns only `httpOnly` ones, `false` returns only the ones that aren't |

Strings are converted with `String()`, and booleans by truthiness. A key whose value is `undefined` counts as not given.

`url` is required: the system can only read by URL, and cannot list all of a partition's cookies.

### Return value

A `Promise` that fulfills with an array, each element being one cookie; for the fields see [The fields of a cookie](cookies.md#the-fields-of-a-cookie). When nothing matches, it is an empty array.

### Exceptions

None are thrown on the spot; the `Promise` is rejected:

**`DOMException`**

`name` is `NotSupportedError`:

- `url` is not given, `url` is an empty string, or `filter` is `null` or not passed: `cookies.get: Android reads cookies by url only; pass filter.url`.
- The Android System WebView on the phone is too old: `cookies.get: reading cookies needs a newer Android System WebView (GET_COOKIE_INFO)`.

**`TypeError`**

- `url` is not a valid URL: `cookies.get: the url is invalid`.
- `url` is not `http` or `https`: `cookies.get: the url must be http or https`.

## Examples

```js
const cookies = session.defaultSession.cookies;
const expiry = Math.floor(Date.now() / 1000) + 3600;
await cookies.set({ url: 'https://a.example.com/', name: 'host', value: '1' });
await cookies.set({ url: 'https://a.example.com/', name: 'site', value: '2', domain: 'example.com', expirationDate: expiry });

/** @param {Cookie[]} list */
const names = (list) => list.map((c) => c.name + '@' + c.domain).sort().join(' ');
console.log(names(await cookies.get({ url: 'https://a.example.com/' })));
console.log(names(await cookies.get({ url: 'https://b.example.com/' })));
console.log(names(await cookies.get({ url: 'https://a.example.com/', session: false })));
```

**Result**: Prints three lines:

```
host@a.example.com site@.example.com
site@.example.com
site@.example.com
```

`host` belongs only to the single host `a.example.com`, and `b.example.com` can't read it; when `site` was written it was given `domain`, so it belongs to `.example.com` and all its subdomains; only `site` has an expiration time.

## Corresponding Android API

`CookieManagerCompat.getCookieInfo(cookieManager, url)` in AndroidX `webkit`; it needs the phone's WebView to support `WebViewFeature.GET_COOKIE_INFO`. Each entry it gives is in `Set-Cookie` form, and the runtime splits it into the fields above; conditions other than `url` are filtered after reading. The style follows Electron's `cookies.get()`.

## See also

- [`cookies.set()`](cookies-set.md)
- [`cookies`](cookies.md)
- [Reading the cookies after a web page signs in](../../guides/web-login.md#reading-the-cookies-after-a-page-signs-in)
