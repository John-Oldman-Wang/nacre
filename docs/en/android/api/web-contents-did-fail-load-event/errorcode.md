---
type: reference
native: "android.webkit.WebResourceError#getErrorCode"
---

# `WebContentsDidFailLoadEvent`: `errorCode` property

The **`errorCode`** property is the error code the system gives, saying why the web page didn't load.

## Value

An integer, one of Android's `WebViewClient.ERROR_*` constants, all negative.

- Read-only. Assigning to it throws `TypeError`.
- When the domain name can't be resolved, it is `-2` (`ERROR_HOST_LOOKUP`). For the meaning of other error codes, see Android's `WebViewClient` documentation.
- When a load started by the app fails, the `cause.code` of the `DOMException` that `loadURL()` / `loadFile()` rejects with is the same number.
- When the event is created with [`new`](constructor.md) without it, it is `0`.

## Examples

```js
/** @param {WebContents} contents */
function explainFailure(contents) {
  contents.addEventListener('did-fail-load', (e) => {
    console.log(e.errorCode === -2 ? 'Cannot find this site' : 'Load failed: ' + e.errorCode);
  });
}
```

**Effect**: when `https://nacre-does-not-exist.invalid/` is loaded, the console prints `Cannot find this site`.

## Corresponding Android API

`WebResourceError.getErrorCode()`, on the error that `WebViewClient.onReceivedError()` receives.

## See also

- [`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md)
- [`did-fail-load`](../web-contents/did-fail-load-event.md)
- [Handling load failures](../../guides/web-pages.md#handling-load-failures)
