---
type: reference
native: "android.webkit.WebViewClient#onPageStarted"
---

# `WebContents`：`did-navigate` 事件

**`did-navigate`** 事件在网页换成一个新的文档时派发。

## 语法

```
contents.addEventListener('did-navigate', (event) => {})
```

## 事件对象

[`WebContentsDidNavigateEvent`](../web-contents-did-navigate-event.md)，除 `type`、`target` 以外带两个字段：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`url`](../web-contents-did-navigate-event/url.md) | 字符串 | 新的地址 |
| [`httpResponseCode`](../web-contents-did-navigate-event/httpresponsecode.md) | 数或者 `null` | 服务器回了 400 或以上时是状态码，其余是 `null` |

不能取消。

## 什么时候派发

每次加载新的文档派发一次，紧接在 [`did-start-loading`](did-start-loading-event.md) 之后：App 加载、重新加载、后退前进、用户点链接、网页的脚本跳转都算。只改了 `#` 后面的部分时不派发。

服务器回 404、500 时照常派发，状态码在 `httpResponseCode` 上，加载本身算成功。

## 示例

```js
/** @param {WebContents} contents */
function watchErrors(contents) {
  contents.addEventListener('did-navigate', (e) => {
    if (e.httpResponseCode !== null) console.log('服务器返回了', e.httpResponseCode, e.url);
  });
}
```

**效果**：加载一个返回 404 的地址时，控制台输出 `服务器返回了 404` 和地址。返回 200 时不输出。

## 对应的 Android API

`WebViewClient.onPageStarted()`；`httpResponseCode` 来自主文档的 `onReceivedHttpError()`。事件名照 Electron 的 `did-navigate`。

## 参见

- [`WebContentsDidNavigateEvent`](../web-contents-did-navigate-event.md)
- [`getURL()`](geturl.md)
