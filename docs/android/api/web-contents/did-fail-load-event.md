---
type: reference
native: "android.webkit.WebViewClient#onReceivedError"
---

# `WebContents`：`did-fail-load` 事件

**`did-fail-load`** 事件在网页的主文档加载失败时派发。

## 语法

```
contents.addEventListener('did-fail-load', (event) => {})
```

## 事件对象

[`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md)，除 `type`、`target` 以外带四个字段：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`errorCode`](../web-contents-did-fail-load-event/errorcode.md) | 数 | 系统的错误码，比如域名解析不了是 `-2` |
| [`errorDescription`](../web-contents-did-fail-load-event/errordescription.md) | 字符串 | 系统给的说明，只适合打日志 |
| [`validatedURL`](../web-contents-did-fail-load-event/validatedurl.md) | 字符串 | 加载失败的那个地址 |
| [`isMainFrame`](../web-contents-did-fail-load-event/ismainframe.md) | 布尔 | 总是 `true` |

不能取消。

## 什么时候派发

- 主文档没加载出来：域名解析不了、没有网络、连不上、本地文件不存在。App 发起的加载和用户点链接引起的加载都派发。
- 之后紧接着派发 [`did-stop-loading`](did-stop-loading-event.md)，不派发 `did-finish-load`。
- App 发起的加载失败时，`loadURL()` / `loadFile()` 的 `Promise` 以 `NetworkError` 拒绝，事件先派发，`Promise` 后拒绝。
- 网页里的图片、脚本这类子资源加载失败、`<iframe>` 加载失败不派发。
- 服务器回 404、500 不算失败，不派发。

加载失败后网页停在原来那一页，不显示错误页。要告诉用户，App 自己显示提示。

## 示例

```js
/** @param {WebContents} contents @param {TextView} banner */
function showFailure(contents, banner) {
  contents.addEventListener('did-fail-load', (e) => {
    banner.text = '没加载出来：' + e.validatedURL;
    banner.visibility = 'visible';
  });
  contents.addEventListener('did-navigate', () => {
    banner.visibility = 'gone';
  });
}
```

**效果**：加载失败时 `banner` 显示出来，写着失败的地址；下一次成功换了文档时隐藏。

## 对应的 Android API

`WebViewClient.onReceivedError(WebView, WebResourceRequest, WebResourceError)`，只看 `request.isForMainFrame()` 是 `true` 的。`errorCode` 是 `error.getErrorCode()`（`WebViewClient.ERROR_*` 之一），`errorDescription` 是 `error.getDescription()`。事件名照 Electron 的 `did-fail-load`。

## 参见

- [`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md)
- [处理加载失败](../../guides/web-pages.md#处理加载失败)
