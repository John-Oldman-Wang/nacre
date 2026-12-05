---
type: reference
native: "androidx.webkit.Profile#getCookieManager"
---

# `Session`: `cookies` property

The read-only **`cookies`** property is this partition's cookies. It has three methods, [`get()`](cookies-get.md), [`set()`](cookies-set.md), and [`remove()`](cookies-remove.md), which read, write, and delete the cookies web pages use in this partition.

## Value

An object with the three methods below.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- For the same partition, every read returns the same object.
- All three methods return a `Promise`, and on an error the `Promise` is rejected; nothing is thrown on the spot.

| Method | Description |
| --- | --- |
| [`cookies.get(filter)`](cookies-get.md) | Reads the cookies a request sent to a given URL would carry, and can filter further by name, domain, and other conditions |
| [`cookies.set(details)`](cookies-set.md) | Writes one. The one with the same name, domain, and path is overwritten |
| [`cookies.remove(url, name)`](cookies-remove.md) | Deletes the cookie with this name under this URL |

It is also an [`EventTarget`](../../../api/event-target.md), but it dispatches no events: the app is not notified when a web page writes a cookie itself or when a cookie expires. To know what is there now, read again with `get()`; for how, see [Reading the cookies after a web page signs in](../../guides/web-login.md#reading-the-cookies-after-a-page-signs-in).

## The fields of a cookie

Each cookie `get()` reads out is a plain object, with fixed fields and order:

| Field | Type | Meaning |
| --- | --- | --- |
| `name` | String | Name |
| `value` | String | Value |
| `domain` | String | Which domain it belongs to. One starting with `.` is also sent to its subdomains; for example `.example.com` is also sent to `a.example.com` |
| `hostOnly` | Boolean | `true`: sent only to the single host `domain`, not to subdomains |
| `path` | String | Sent only to this path and the URLs under it |
| `secure` | Boolean | `true`: sent only in `https` requests |
| `httpOnly` | Boolean | `true`: scripts in the web page can't see it when reading `document.cookie` |
| `session` | Boolean | `true`: has no expiration time |
| `expirationDate` | Number | Expiration time, in seconds since 1970. When `session` is `true` this field is absent |
| `sameSite` | String | Whether cross-site requests carry it: `'no_restriction'` (carry), `'lax'`, `'strict'`. One not given when written reads back as `'no_restriction'` |

## Examples

```js
const cookies = session.defaultSession.cookies;
await cookies.set({ url: 'https://example.com/', name: 'token', value: 'abc' });
const list = await cookies.get({ url: 'https://example.com/' });
console.log(JSON.stringify(list[0]));
await cookies.remove('https://example.com/', 'token');
console.log((await cookies.get({ url: 'https://example.com/', name: 'token' })).length);
```

**Result**: First prints `{"name":"token","value":"abc","domain":"example.com","hostOnly":true,"path":"/","secure":false,"httpOnly":false,"session":true,"sameSite":"no_restriction"}`, then prints `0`.

## Corresponding Android API

The default partition is the system's `CookieManager.getInstance()`; other partitions are `Profile.getCookieManager()` in AndroidX `webkit`. Reading uses `CookieManagerCompat.getCookieInfo()`, and writing uses `CookieManager.setCookie()` followed by `flush()`. The style follows Electron's `ses.cookies`.

## See also

- [`Session`](../session.md)
- [Managing a web page's sign-in state](../../guides/web-login.md)
