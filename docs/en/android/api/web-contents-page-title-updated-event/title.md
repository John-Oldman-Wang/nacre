---
type: reference
native: "android.webkit.WebChromeClient#onReceivedTitle"
---

# `WebContentsPageTitleUpdatedEvent`: `title` property

The **`title`** property is the new title of the web page.

## Value

A string.

- Read-only. Assigning to it throws `TypeError`.
- It is the content of the page's `<title>`, or the value the page's script wrote to `document.title`.
- When the event is created with [`new`](constructor.md) without it, it is `''`.

## Examples

```js
/** @param {WebContents} contents @param {TextView} heading */
function showTitle(contents, heading) {
  contents.addEventListener('page-title-updated', (e) => {
    heading.text = e.title;
  });
}
```

**Effect**: each time the title of the web page changes, `heading` shows the new title.

## Corresponding Android API

The second parameter of `WebChromeClient.onReceivedTitle(WebView, String)`, with `null` becoming `''`.

## See also

- [`WebContentsPageTitleUpdatedEvent`](../web-contents-page-title-updated-event.md)
- [`page-title-updated`](../web-contents/page-title-updated-event.md)
- [`getTitle()`](../web-contents/gettitle.md)
