---
type: reference
native: "android.webkit.WebResourceRequest#getUrl"
---

# `WebContentsDidFailLoadEvent`: `validatedURL` property

The **`validatedURL`** property is the address that failed to load.

## Value

A string, the full address.

- Read-only. Assigning to it throws `TypeError`.
- After a load fails, the web page stays on the page it was on, so [`getURL()`](../web-contents/geturl.md) isn't necessarily this address; to know which address failed, read this property.
- When the event is created with [`new`](constructor.md) without it, it is `''`.

## Examples

```js
/** @param {WebContents} contents */
function retryOnce(contents) {
  let retried = false;
  contents.addEventListener('did-fail-load', (e) => {
    if (retried) return;
    retried = true;
    setTimeout(() => contents.loadURL(e.validatedURL), 2000);
  });
}
```

**Effect**: the first time the web page fails to load, it tries the same address once more after 2 seconds.

## Corresponding Android API

`WebResourceRequest.getUrl()`, on the request that `WebViewClient.onReceivedError()` receives.

## See also

- [`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md)
- [`did-fail-load`](../web-contents/did-fail-load-event.md)
