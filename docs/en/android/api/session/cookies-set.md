---
type: reference
native: "android.webkit.CookieManager#setCookie"
---

# `Session`: `cookies.set()` method

The **`cookies.set()`** method writes one cookie into this partition. The one with the same name, domain, and path is overwritten.

## Syntax

```
cookies.set(details)
```

### Parameters

**`details`**

An object:

| Key | Required | Default | Description |
| --- | --- | --- | --- |
| `url` | Yes | | Which URL this cookie belongs to; must be `http` or `https`. When `domain` isn't given, it belongs only to this URL's host |
| `name` | No | `''` | Name |
| `value` | No | `''` | Value |
| `domain` | No | | If given, it belongs to this domain and all its subdomains, and reads back with a leading `.` (writing `'example.com'` reads back `'.example.com'`) |
| `path` | No | `'/'` | Sent only to this path and the URLs under it. An empty string counts as `'/'` |
| `secure` | No | `false` | `true`: sent only in `https` requests |
| `httpOnly` | No | `false` | `true`: scripts in the web page can't see it when reading `document.cookie` |
| `expirationDate` | No | | Expiration time, in seconds since 1970, converted with `Number()`. If omitted, it is a cookie with no expiration time |
| `sameSite` | No | | `'unspecified'`, `'no_restriction'`, `'lax'`, `'strict'`. The first two both mean not writing this attribute, and read back as `'no_restriction'` |

Strings are converted with `String()`, and booleans by truthiness. A key whose value is `undefined` counts as not given.

### Return value

A `Promise` that fulfills with `undefined` after writing.

### Exceptions

None are thrown on the spot; the `Promise` is rejected:

**`TypeError`**

- `details` is `null`, is not an object, or is not passed: `cookies.set needs a details object, got null`, ending with the value passed in.
- `url` is not given or is not a valid URL: `cookies.set: the url is invalid`.
- `url` is not `http` or `https`: `cookies.set: the url must be http or https`.
- `expirationDate` is not a finite number after conversion: `expirationDate must be a finite number, got "abc"`, ending with the value passed in.
- `sameSite` is not one of the four: `sameSite has no value "none"; expected one of: unspecified / no_restriction / lax / strict`, with the quoted part being the value passed in.
- The system rejects the cookie (for example, `secure: true` on an `http` URL): `cookies.set: these details do not make a valid cookie`.

In all these error cases nothing is written.

## Description

**An already expired cookie is the same as deleting.** When `expirationDate` is a time in the past, the one with the same name, domain, and path is overwritten and then expires immediately, so it can't be read.

**Cookies the system doesn't accept.** The system doesn't accept some combinations, such as writing a `secure` cookie for an `http` URL; in that case, the `Promise` rejects with `TypeError`.

## Examples

```js
const cookies = session.defaultSession.cookies;
await cookies.set({
  url: 'https://example.com/',
  name: 'token',
  value: 'abc123',
  domain: 'example.com',
  secure: true,
  httpOnly: true,
  sameSite: 'lax',
  expirationDate: Math.floor(Date.now() / 1000) + 30 * 24 * 3600,
});
const [token] = await cookies.get({ url: 'https://shop.example.com/', name: 'token' });
console.log(token.domain, token.hostOnly, token.secure, token.httpOnly, token.sameSite, token.session);
```

**Result**: The console prints `.example.com false true true lax false`. This cookie expires after 30 days, `https` requests to `example.com` and its subdomains all carry it, and scripts in the web page can't read it.

## Corresponding Android API

`CookieManager.setCookie(url, value, callback)`, followed by `CookieManager.flush()` after writing. `details` is assembled into `Set-Cookie` form and handed to it. The style follows Electron's `cookies.set()`.

## See also

- [`cookies.get()`](cookies-get.md)
- [`cookies.remove()`](cookies-remove.md)
- [Writing the sign-in state before opening a web page](../../guides/web-login.md#writing-the-sign-in-state-before-opening-the-page)
