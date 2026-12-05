---
type: reference
native: "androidx.webkit.ProfileStore#getOrCreateProfile"
---

# `session`：`fromPartition()` 方法

**`session.fromPartition()`** 方法按分区名拿到一个存储分区。分区名和建 `WebView` 时的 `webPreferences.partition` 是同一种写法。

## 语法

```
session.fromPartition(partition)
```

### 参数

**`partition`**

分区名，字符串，按 `String()` 转换：

| 写法 | 得到 |
| --- | --- |
| `''` 或 `'persist:'` | 默认分区，就是 [`session.defaultSession`](defaultsession.md) |
| `'persist:名字'` | 这个名字的分区，没有就新建一个，存在手机上 |

### 返回值

[`Session`](../session.md)。同一个分区名每次返回同一个对象，和 `partition` 写了同一个名字的网页的 [`webContents.session`](../web-contents/session.md) 相等。

### 异常

**`DOMException`**

`name` 是 `NotSupportedError`：

- 分区名不带 `persist:`：`session.fromPartition: in-memory partitions are not supported on Android; use 'persist:<name>'`。
- 要 `persist:名字` 的分区，但手机上的 Android System WebView 版本太旧：`session.fromPartition: partitions need a newer Android System WebView (MULTI_PROFILE)`。

都是当场抛，不是返回被拒绝的 `Promise`。

## 示例

```js
const shop = session.fromPartition('persist:shop');
const web = new WebView({ webPreferences: { partition: 'persist:shop' } });
console.log(shop === web.webContents.session, shop === session.defaultSession);
```

**结果**：控制台输出 `true false`。

```js
try {
  session.fromPartition('guest');
} catch (err) {
  console.log(err instanceof DOMException ? err.name : err);
}
```

**结果**：控制台输出 `NotSupportedError`。

## 对应的 Android API

AndroidX `webkit` 的 `ProfileStore.getInstance().getOrCreateProfile(name)`，名字是整个分区名（连同 `persist:`）。要手机上的 WebView 支持 `WebViewFeature.MULTI_PROFILE`。写法照 Electron 的 `session.fromPartition()`。

## 参见

- [`session.defaultSession`](defaultsession.md)
- [存储分区](../web-view.md#存储分区)
- [多个账号分开存](../../guides/web-login.md#多个账号分开存)
