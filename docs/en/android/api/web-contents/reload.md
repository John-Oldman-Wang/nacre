---
type: reference
native: "android.webkit.WebView#reload"
---

# `WebContents`: `reload()` method

The **`reload()`** method reloads the current address.

## Syntax

```
reload()
```

### Parameters

None.

### Return value

None (`undefined`). A reload dispatches a round of loading events: `did-start-loading`, `did-navigate`, `did-finish-load`, `did-stop-loading`, but not [`will-navigate`](will-navigate-event.md). To know when loading finishes, listen for [`did-stop-loading`](did-stop-loading-event.md).

### Exceptions

**`DOMException`**

`name` is `InvalidStateError`:

- The `WebView` hasn't been put in an activity yet: `Failed to execute 'reload': the view is not attached to an activity`.
- The web page is already destroyed: `Failed to execute 'reload' on 'WebContents': the web contents is destroyed`.
- The web page's process is gone: `Failed to execute 'reload' on 'WebContents': the web page's process is gone; create a new WebView`.

## Description

A reload gives you a freshly loaded web page. The web page's earlier state (a half-filled form, variables in scripts) doesn't stay. Data the web page stored in `localStorage` and cookies is still there.

After the web page's process is gone, `reload()` can't be used to recover; create a new `WebView`. See [When the web page's process is gone](../web-contents.md#when-the-web-pages-process-is-gone).

## Examples

```js
/** @param {WebContents} contents */
function refreshEveryMinute(contents) {
  setInterval(() => {
    if (!contents.isDestroyed() && contents.getURL() !== '') contents.reload();
  }, 60000);
}
```

**Effect**: After the web page has been put in an activity and loaded, it reloads once every 60 seconds. After the web page is destroyed it is no longer called, so it doesn't throw. While the view is taken off the activity, `getURL()` is an empty string and it isn't called either.

## Corresponding Android API

`WebView.reload()`. The shape follows Electron's `contents.reload()`.

## See also

- [`loadURL()`](loadurl.md)
- [`navigationHistory`](navigationhistory.md): back and forward
