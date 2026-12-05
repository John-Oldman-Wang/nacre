---
type: reference
native: "androidx.webkit.WebViewCompat#getProfile"
---

# `WebContents`：`session` 属性

**`session`** 只读属性是这张网页的数据所在的存储分区，一个 [`Session`](../session.md)。

## 值

[`Session`](../session.md)。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 由建 `WebView` 时的 `webPreferences.partition` 决定，之后不变。没写 `partition` 的网页是 [`session.defaultSession`](../session/defaultsession.md)。
- 同一个分区永远是同一个对象：`partition` 写了同一个名字的网页，读到的 `session` 相等，也和 [`session.fromPartition()`](../session/frompartition.md) 拿到的相等。
- 视图自由时也读得到。

## 示例

```js
const shop = new WebView({ webPreferences: { partition: 'persist:shop' } });
const plain = new WebView();
console.log(shop.webContents.session === session.fromPartition('persist:shop'));
console.log(plain.webContents.session === session.defaultSession);
```

**结果**：控制台输出两次 `true`。

```js
/** @param {WebContents} contents */
async function logout(contents) {
  await contents.session.clearStorageData();
  contents.reload();
}
```

**效果**：这张网页所在分区的 cookie、缓存和网页存的数据全部清掉，网页重新加载，这一次的请求不带 cookie。

## 对应的 Android API

AndroidX `webkit` 的 `WebViewCompat.getProfile(webView)`。写法照 Electron 的 `contents.session`。

## 参见

- [`Session`](../session.md)
- [存储分区](../web-view.md#存储分区)
- [管理网页的登录状态](../../guides/web-login.md)
