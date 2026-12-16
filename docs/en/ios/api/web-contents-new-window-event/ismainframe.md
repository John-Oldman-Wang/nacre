---
type: reference
native: WebContentsNewWindowEvent.isMainFrame
---

# `WebContentsNewWindowEvent`: `isMainFrame` property

The **`isMainFrame`** property indicates whether the frame that initiated the new-window request is the main frame.

## Value

Boolean.

- `true` when initiated by the main frame; `false` when initiated inside an `<iframe>`.
- Read-only. Assigning to it throws `TypeError`.
- When created with [`new`](constructor.md) without this option, it is `true`.

## Examples

```js
const contents = new WebView().webContents;
contents.addEventListener('new-window', (e) => {
  if (e.isMainFrame) {
    contents.loadURL(e.url);
  }
});
```

**Effect**: loads the URL in the current `WebView` only when the request originates from the main frame.

## Corresponding iOS API

`navigationAction.sourceFrame.isMainFrame` (`true` when `sourceFrame` is `nil`).

## See also

- [`WebContentsNewWindowEvent`](../web-contents-new-window-event.md)
