---
type: reference
native: "android.webkit.WebChromeClient#onReceivedTitle"
---

# `WebContentsPageTitleUpdatedEvent`：`title` 属性

**`title`** 属性是网页新的标题。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 是网页 `<title>` 的内容，或者网页的脚本给 `document.title` 写的值。
- 用 [`new`](constructor.md) 创建时没给，是 `''`。

## 示例

```js
/** @param {WebContents} contents @param {TextView} heading */
function showTitle(contents, heading) {
  contents.addEventListener('page-title-updated', (e) => {
    heading.text = e.title;
  });
}
```

**效果**：网页的标题每变一次，`heading` 显示新的标题。

## 对应的 Android API

`WebChromeClient.onReceivedTitle(WebView, String)` 的第二个参数，`null` 变成 `''`。

## 参见

- [`WebContentsPageTitleUpdatedEvent`](../web-contents-page-title-updated-event.md)
- [`page-title-updated`](../web-contents/page-title-updated-event.md)
- [`getTitle()`](../web-contents/gettitle.md)
