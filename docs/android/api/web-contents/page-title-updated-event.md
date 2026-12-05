---
type: reference
native: "android.webkit.WebChromeClient#onReceivedTitle"
---

# `WebContents`：`page-title-updated` 事件

**`page-title-updated`** 事件在网页的标题变了时派发。

## 语法

```
contents.addEventListener('page-title-updated', (event) => {})
```

## 事件对象

[`WebContentsPageTitleUpdatedEvent`](../web-contents-page-title-updated-event.md)，除 `type`、`target` 以外带一个字段：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`title`](../web-contents-page-title-updated-event/title.md) | 字符串 | 新的标题 |

不能取消。

## 什么时候派发

- 加载的网页有 `<title>` 时。它可能在 `loadURL()` 兑现之后才到。
- 网页的脚本改了 `document.title` 时。

## 示例

```js
/** @param {WebContents} contents @param {TextView} heading */
function followTitle(contents, heading) {
  contents.addEventListener('page-title-updated', (e) => {
    heading.text = e.title;
  });
}
```

**效果**：网页的标题每变一次，`heading` 的文字跟着变。

## 对应的 Android API

`WebChromeClient.onReceivedTitle(WebView, String)`。事件名照 Electron 的 `page-title-updated`。

## 参见

- [`getTitle()`](gettitle.md)
- [`WebContentsPageTitleUpdatedEvent`](../web-contents-page-title-updated-event.md)
