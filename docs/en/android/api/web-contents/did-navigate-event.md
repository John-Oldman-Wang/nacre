---
type: reference
native: "android.webkit.WebViewClient#onPageStarted"
---

# `WebContents`: `did-navigate` event

The **`did-navigate`** event is dispatched when the web page switches to a new document.

## Syntax

```
contents.addEventListener('did-navigate', (event) => {})
```

## Event object

[`WebContentsDidNavigateEvent`](../web-contents-did-navigate-event.md), which has two fields besides `type` and `target`:

| Field | Type | Meaning |
| --- | --- | --- |
| [`url`](../web-contents-did-navigate-event/url.md) | string | The new address |
| [`httpResponseCode`](../web-contents-did-navigate-event/httpresponsecode.md) | number or `null` | The status code when the server answered 400 or above; `null` otherwise |

It can't be canceled.

## When it is dispatched

It is dispatched once for each new document that loads, right after [`did-start-loading`](did-start-loading-event.md): loading by the app, reloading, going back or forward, the user tapping a link, and a script in the web page navigating all count. It isn't dispatched when only the part after `#` changed.

When the server answers 404 or 500, it is dispatched as usual, the status code is on `httpResponseCode`, and the load itself counts as successful.

## Examples

```js
/** @param {WebContents} contents */
function watchErrors(contents) {
  contents.addEventListener('did-navigate', (e) => {
    if (e.httpResponseCode !== null) console.log('The server returned', e.httpResponseCode, e.url);
  });
}
```

**Effect**: When you load an address that returns 404, the console prints `The server returned 404` and the address. For a 200 response it prints nothing.

## Corresponding Android API

`WebViewClient.onPageStarted()`; `httpResponseCode` comes from `onReceivedHttpError()` for the main document. The event name follows Electron's `did-navigate`.

## See also

- [`WebContentsDidNavigateEvent`](../web-contents-did-navigate-event.md)
- [`getURL()`](geturl.md)
