---
type: reference
native: "android.webkit.WebResourceResponse#getStatusCode"
---

# `WebContentsDidNavigateEvent`: `httpResponseCode` property

The **`httpResponseCode`** property is the HTTP status code the server replied with for this document, present only on errors.

## Value

A number, or `null`.

- Read-only. Assigning to it throws `TypeError`.
- When the server replied with 400 or above (for example 404 or 500), it is that status code.
- When the server replied normally (for example 200), it is `null`: the system doesn't tell the app the status code of a success.
- For a web page that isn't HTTP (a `data:` address, a local web page), it is `null`.
- When the event is created with [`new`](constructor.md) without it, it is `null`.

## Examples

```js
/** @param {WebContents} contents */
function reportHttpErrors(contents) {
  contents.addEventListener('did-navigate', (e) => {
    if (e.httpResponseCode !== null && e.httpResponseCode >= 500) {
      console.log('Server error', e.httpResponseCode, e.url);
    }
  });
}
```

**Effect**: when the server replies to the web page with 500 or above, the console prints the status code and the address. The web page shows what the server sent, as usual.

## Corresponding Android API

`WebResourceResponse.getStatusCode()`, on the response that `WebViewClient.onReceivedHttpError()` receives for the main document.

## See also

- [`WebContentsDidNavigateEvent`](../web-contents-did-navigate-event.md)
- [`did-navigate`](../web-contents/did-navigate-event.md)
