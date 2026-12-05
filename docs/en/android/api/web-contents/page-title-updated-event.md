---
type: reference
native: "android.webkit.WebChromeClient#onReceivedTitle"
---

# `WebContents`: `page-title-updated` event

The **`page-title-updated`** event is dispatched when the web page's title changes.

## Syntax

```
contents.addEventListener('page-title-updated', (event) => {})
```

## Event object

[`WebContentsPageTitleUpdatedEvent`](../web-contents-page-title-updated-event.md), which has one field besides `type` and `target`:

| Field | Type | Meaning |
| --- | --- | --- |
| [`title`](../web-contents-page-title-updated-event/title.md) | string | The new title |

It can't be canceled.

## When it is dispatched

- When the loaded web page has a `<title>`. It may arrive after `loadURL()` fulfills.
- When a script in the web page changes `document.title`.

## Examples

```js
/** @param {WebContents} contents @param {TextView} heading */
function followTitle(contents, heading) {
  contents.addEventListener('page-title-updated', (e) => {
    heading.text = e.title;
  });
}
```

**Effect**: Each time the web page's title changes, the text of `heading` follows.

## Corresponding Android API

`WebChromeClient.onReceivedTitle(WebView, String)`. The event name follows Electron's `page-title-updated`.

## See also

- [`getTitle()`](gettitle.md)
- [`WebContentsPageTitleUpdatedEvent`](../web-contents-page-title-updated-event.md)
