---
type: reference
native: "androidx.webkit.WebViewCompat#getProfile"
---

# `WebContents`: `session` property

The read-only **`session`** property is the storage partition this web page's data lives in, a [`Session`](../session.md).

## Value

A [`Session`](../session.md).

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is decided by `webPreferences.partition` when the `WebView` was created and doesn't change afterward. A web page without `partition` uses [`session.defaultSession`](../session/defaultsession.md).
- The same partition is always the same object: web pages whose `partition` has the same name read equal `session` values, which are also equal to what [`session.fromPartition()`](../session/frompartition.md) returns.
- It can also be read while the view is free.

## Examples

```js
const shop = new WebView({ webPreferences: { partition: 'persist:shop' } });
const plain = new WebView();
console.log(shop.webContents.session === session.fromPartition('persist:shop'));
console.log(plain.webContents.session === session.defaultSession);
```

**Result**: The console prints `true` twice.

```js
/** @param {WebContents} contents */
async function logout(contents) {
  await contents.session.clearStorageData();
  contents.reload();
}
```

**Effect**: The cookies, cache, and data stored by web pages in this web page's partition are all cleared, and the web page reloads; this time the request carries no cookies.

## Corresponding Android API

AndroidX `webkit`'s `WebViewCompat.getProfile(webView)`. The shape follows Electron's `contents.session`.

## See also

- [`Session`](../session.md)
- [Storage partitions](../web-view.md#storage-partitions)
- [Managing a web page's sign-in state](../../guides/web-login.md)
