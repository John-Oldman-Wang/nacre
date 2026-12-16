---
type: reference
native: WebContentsNewWindowEvent.url
---

# `WebContentsNewWindowEvent`：`url` 属性

**`url`** 属性是网页请求打开的地址。

## 值

字符串。是网页给的，属于不可信的输入，按它做事之前先检查。

- 只读。给它赋值抛 `TypeError`。
- 用 [`new`](constructor.md) 创建时没给，是空串。

## 示例

```js
const contents = new WebView().webContents;
contents.addEventListener('new-window', (e) => {
  if (e.url.startsWith('https://example.com/')) {
    contents.loadURL(e.url);
  }
});
```

**效果**：新窗口请求的地址属于 `https://example.com/` 时，在当前 `WebView` 里加载它。

## 对应的 iOS API

`webView:createWebViewWithConfiguration:forNavigationAction:windowFeatures:` 里 `navigationAction.request.URL`。

## 参见

- [`WebContentsNewWindowEvent`](../web-contents-new-window-event.md)
