---
type: reference
native: "android.webkit.WebResourceError#getErrorCode"
---

# `WebContentsDidFailLoadEvent`：`errorCode` 属性

**`errorCode`** 属性是系统给的错误码，说明网页为什么没加载出来。

## 值

整数，Android 的 `WebViewClient.ERROR_*` 常量之一，都是负数。

- 只读。给它赋值抛 `TypeError`。
- 域名解析不了时是 `-2`（`ERROR_HOST_LOOKUP`）。别的错误码的含义见 Android 的 `WebViewClient` 文档。
- App 发起的加载失败时，`loadURL()` / `loadFile()` 拒绝的 `DOMException` 的 `cause.code` 是同一个数。
- 用 [`new`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
/** @param {WebContents} contents */
function explainFailure(contents) {
  contents.addEventListener('did-fail-load', (e) => {
    console.log(e.errorCode === -2 ? '找不到这个网站' : '加载失败：' + e.errorCode);
  });
}
```

**效果**：加载 `https://nacre-does-not-exist.invalid/` 时，控制台输出 `找不到这个网站`。

## 对应的 Android API

`WebResourceError.getErrorCode()`，`WebViewClient.onReceivedError()` 收到的那个错误上。

## 参见

- [`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md)
- [`did-fail-load`](../web-contents/did-fail-load-event.md)
- [处理加载失败](../../guides/web-pages.md#处理加载失败)
