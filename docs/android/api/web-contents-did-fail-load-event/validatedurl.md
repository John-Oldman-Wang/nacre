---
type: reference
native: "android.webkit.WebResourceRequest#getUrl"
---

# `WebContentsDidFailLoadEvent`：`validatedURL` 属性

**`validatedURL`** 属性是加载失败的那个地址。

## 值

字符串，完整的地址。

- 只读。给它赋值抛 `TypeError`。
- 加载失败之后网页停在原来那一页，[`getURL()`](../web-contents/geturl.md) 不一定是这个地址；要知道哪个地址失败了，读这个属性。
- 用 [`new`](constructor.md) 创建时没给，是 `''`。

## 示例

```js
/** @param {WebContents} contents */
function retryOnce(contents) {
  let retried = false;
  contents.addEventListener('did-fail-load', (e) => {
    if (retried) return;
    retried = true;
    setTimeout(() => contents.loadURL(e.validatedURL), 2000);
  });
}
```

**效果**：网页第一次加载失败时，2 秒之后再试一次同一个地址。

## 对应的 Android API

`WebResourceRequest.getUrl()`，`WebViewClient.onReceivedError()` 收到的那个请求上。

## 参见

- [`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md)
- [`did-fail-load`](../web-contents/did-fail-load-event.md)
