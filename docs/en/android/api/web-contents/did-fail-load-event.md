---
type: reference
native: "android.webkit.WebViewClient#onReceivedError"
---

# `WebContents`: `did-fail-load` event

The **`did-fail-load`** event is dispatched when the web page's main document fails to load.

## Syntax

```
contents.addEventListener('did-fail-load', (event) => {})
```

## Event object

[`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md), which has four fields besides `type` and `target`:

| Field | Type | Meaning |
| --- | --- | --- |
| [`errorCode`](../web-contents-did-fail-load-event/errorcode.md) | number | The system's error code, for example `-2` when the host name can't be resolved |
| [`errorDescription`](../web-contents-did-fail-load-event/errordescription.md) | string | The description the system gives; only suitable for logging |
| [`validatedURL`](../web-contents-did-fail-load-event/validatedurl.md) | string | The address that failed to load |
| [`isMainFrame`](../web-contents-did-fail-load-event/ismainframe.md) | boolean | Always `true` |

It can't be canceled.

## When it is dispatched

- The main document didn't load: the host name can't be resolved, there is no network, the connection fails, or the local file doesn't exist. Loads started by the app and loads caused by the user tapping a link both dispatch it.
- [`did-stop-loading`](did-stop-loading-event.md) is dispatched right after; `did-finish-load` is not.
- When a load started by the app fails, the `Promise` of `loadURL()` / `loadFile()` rejects with `NetworkError`. The event is dispatched first and the `Promise` rejects after.
- It isn't dispatched when a subresource such as an image or script in the web page fails to load, or when an `<iframe>` fails to load.
- A 404 or 500 response from the server doesn't count as a failure and doesn't dispatch it.

After a failed load the web page stays on the previous page and doesn't show an error page. To tell the user, have the app show a message.

## Examples

```js
/** @param {WebContents} contents @param {TextView} banner */
function showFailure(contents, banner) {
  contents.addEventListener('did-fail-load', (e) => {
    banner.text = 'Failed to load: ' + e.validatedURL;
    banner.visibility = 'visible';
  });
  contents.addEventListener('did-navigate', () => {
    banner.visibility = 'gone';
  });
}
```

**Effect**: When a load fails, `banner` is shown with the failed address; it is hidden when the next document is successfully replaced.

## Corresponding Android API

`WebViewClient.onReceivedError(WebView, WebResourceRequest, WebResourceError)`, looking only at the ones where `request.isForMainFrame()` is `true`. `errorCode` is `error.getErrorCode()` (one of `WebViewClient.ERROR_*`), and `errorDescription` is `error.getDescription()`. The event name follows Electron's `did-fail-load`.

## See also

- [`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md)
- [Handling load failures](../../guides/web-pages.md#handling-load-failures)
