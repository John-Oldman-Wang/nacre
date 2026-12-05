---
type: reference
native: "android.webkit.CookieManager#getInstance"
---

# `session`: `defaultSession` property

The read-only **`session.defaultSession`** property is the default storage partition, a [`Session`](../session.md).

## Value

[`Session`](../session.md).

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Every read returns the same object, which is equal to `session.fromPartition('')` and `session.fromPartition('persist:')`.
- All web pages created without `webPreferences.partition` use it: their [`webContents.session`](../web-contents/session.md) is this object.
- You don't need to create a web page first; it can be read at any time.

## Examples

```js
const ses = session.defaultSession;
console.log(ses === session.fromPartition(''), ses === new WebView().webContents.session);
```

**Result**: The console prints `true true`.

```js
await session.defaultSession.cookies.set({ url: 'https://example.com/', name: 'lang', value: 'zh' });
```

**Effect**: The default partition gains a cookie `lang=zh` that belongs to `example.com`; when a web page with no partition written opens `https://example.com/`, it can see it by reading `document.cookie`.

## Corresponding Android API

The system's singletons `CookieManager.getInstance()` and `WebStorage.getInstance()`: the default partition is the set they manage. The style follows Electron's `session.defaultSession`.

## See also

- [`session.fromPartition()`](frompartition.md)
- [`Session`](../session.md)
