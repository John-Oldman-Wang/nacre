---
type: reference
native: WebContentsNewWindowEvent.isMainFrame
---

# `WebContentsNewWindowEvent`：`isMainFrame` 属性

**`isMainFrame`** 属性表示发起这次新窗口请求的框架是不是主框架。

## 值

布尔值。

- 主框架发起请求时是 `true`，`<iframe>` 里发起时是 `false`。
- 只读。给它赋值抛 `TypeError`。
- 用 [`new`](constructor.md) 创建时没给，是 `true`。

## 示例

```js
const contents = new WebView().webContents;
contents.addEventListener('new-window', (e) => {
  if (e.isMainFrame) {
    contents.loadURL(e.url);
  }
});
```

**效果**：只有主框架发起的新窗口请求才在当前 `WebView` 里加载。

## 对应的 iOS API

`navigationAction.sourceFrame.isMainFrame`。`sourceFrame` 为 `nil` 时按 `true` 处理。

## 参见

- [`WebContentsNewWindowEvent`](../web-contents-new-window-event.md)
