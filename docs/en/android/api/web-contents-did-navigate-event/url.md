---
type: reference
native: "android.webkit.WebViewClient#onPageStarted"
---

# `WebContentsDidNavigateEvent`: `url` property

The **`url`** property is the address of the new document the web page switched to.

## Value

A string, the full address.

- Read-only. Assigning to it throws `TypeError`.
- When the event is created with [`new`](constructor.md) without it, it is `''`.

## Examples

```js
/** @param {WebContents} contents */
function rememberLastPage(contents) {
  contents.addEventListener('did-navigate', (e) => {
    application.storage.set('lastPage', e.url);
  });
}
```

**Effect**: each time the web page switches to a new document, its address is saved in local storage, so the next time the app opens it can continue loading from here.

## Corresponding Android API

The second parameter of `WebViewClient.onPageStarted(WebView, String, Bitmap)`.

## See also

- [`WebContentsDidNavigateEvent`](../web-contents-did-navigate-event.md)
- [`did-navigate`](../web-contents/did-navigate-event.md)
