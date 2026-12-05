---
type: reference
native: "androidx.webkit.ProfileStore#getOrCreateProfile"
---

# `session`: `fromPartition()` method

The **`session.fromPartition()`** method gets a storage partition by its name. A partition name is written the same way as `webPreferences.partition` when creating a `WebView`.

## Syntax

```
session.fromPartition(partition)
```

### Parameters

**`partition`**

The partition name, a string, converted with `String()`:

| Written as | You get |
| --- | --- |
| `''` or `'persist:'` | The default partition, which is [`session.defaultSession`](defaultsession.md) |
| `'persist:name'` | The partition with this name; if there isn't one, a new one is created, stored on the phone |

### Return value

A [`Session`](../session.md). The same partition name returns the same object every time, equal to the [`webContents.session`](../web-contents/session.md) of a web page whose `partition` is written with the same name.

### Exceptions

**`DOMException`**

`name` is `NotSupportedError`:

- The partition name has no `persist:`: `session.fromPartition: in-memory partitions are not supported on Android; use 'persist:<name>'`.
- A `persist:name` partition is requested, but the Android System WebView on the phone is too old: `session.fromPartition: partitions need a newer Android System WebView (MULTI_PROFILE)`.

Both are thrown on the spot, not returned as a rejected `Promise`.

## Examples

```js
const shop = session.fromPartition('persist:shop');
const web = new WebView({ webPreferences: { partition: 'persist:shop' } });
console.log(shop === web.webContents.session, shop === session.defaultSession);
```

**Result**: The console prints `true false`.

```js
try {
  session.fromPartition('guest');
} catch (err) {
  console.log(err instanceof DOMException ? err.name : err);
}
```

**Result**: The console prints `NotSupportedError`.

## Corresponding Android API

`ProfileStore.getInstance().getOrCreateProfile(name)` in AndroidX `webkit`, where the name is the whole partition name (including `persist:`). It needs the phone's WebView to support `WebViewFeature.MULTI_PROFILE`. The style follows Electron's `session.fromPartition()`.

## See also

- [`session.defaultSession`](defaultsession.md)
- [Storage partitions](../web-view.md#storage-partitions)
- [Keeping multiple accounts apart](../../guides/web-login.md#storing-several-accounts-separately)
