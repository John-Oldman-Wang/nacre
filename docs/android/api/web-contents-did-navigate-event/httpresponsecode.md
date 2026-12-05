---
type: reference
native: "android.webkit.WebResourceResponse#getStatusCode"
---

# `WebContentsDidNavigateEvent`：`httpResponseCode` 属性

**`httpResponseCode`** 属性是服务器对这个文档回的 HTTP 状态码，只在出错时有。

## 值

数，或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 服务器回了 400 或以上（比如 404、500）时，是那个状态码。
- 服务器正常回了（比如 200）时是 `null`：系统不告诉 App 成功的状态码。
- 不是 HTTP 的网页（`data:` 地址、本地网页）是 `null`。
- 用 [`new`](constructor.md) 创建时没给，是 `null`。

## 示例

```js
/** @param {WebContents} contents */
function reportHttpErrors(contents) {
  contents.addEventListener('did-navigate', (e) => {
    if (e.httpResponseCode !== null && e.httpResponseCode >= 500) {
      console.log('服务器出错了', e.httpResponseCode, e.url);
    }
  });
}
```

**效果**：服务器对网页回 500 或以上时，控制台输出状态码和地址。网页照常显示服务器回的内容。

## 对应的 Android API

`WebResourceResponse.getStatusCode()`，主文档的 `WebViewClient.onReceivedHttpError()` 收到的那个回应上。

## 参见

- [`WebContentsDidNavigateEvent`](../web-contents-did-navigate-event.md)
- [`did-navigate`](../web-contents/did-navigate-event.md)
