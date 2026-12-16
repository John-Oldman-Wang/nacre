---
type: reference
native: WebContentsNewWindowEvent.url
---

# `WebContentsNewWindowEvent`: `url` property

The **`url`** property is the URL requested to open in a new window.

## Value

String. It comes from the web page and is untrusted input; validate it before acting on it.

- Read-only. Assigning to it throws `TypeError`.
- When created with [`new`](constructor.md) without this option, it is an empty string.

## Examples

```js
const contents = new WebView().webContents;
contents.addEventListener('new-window', (e) => {
  if (e.url.startsWith('https://example.com/')) {
    contents.loadURL(e.url);
  }
});
```

**Effect**: when the requested URL starts with `https://example.com/`, loads it in the current `WebView`.

## Corresponding iOS API

`navigationAction.request.URL` in `webView:createWebViewWithConfiguration:forNavigationAction:windowFeatures:`.

## See also

- [`WebContentsNewWindowEvent`](../web-contents-new-window-event.md)
