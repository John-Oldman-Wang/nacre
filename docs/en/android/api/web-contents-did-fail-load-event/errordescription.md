---
type: reference
native: "android.webkit.WebResourceError#getDescription"
---

# `WebContentsDidFailLoadEvent`: `errorDescription` property

The **`errorDescription`** property is the system's description of the failure.

## Value

A string, the description the system wrote.

- Read-only. Assigning to it throws `TypeError`.
- The text is up to the system and may differ between versions of Android System WebView. Use it only for logging; to tell which kind of error it was, use [`errorCode`](errorcode.md).
- When the event is created with [`new`](constructor.md) without it, it is `''`.

## Examples

```js
/** @param {WebContents} contents */
function logFailures(contents) {
  contents.addEventListener('did-fail-load', (e) => {
    console.error('Load failed', e.errorCode, e.errorDescription, e.validatedURL);
  });
}
```

**Effect**: when a web page fails to load, the console prints the error code, the system's description, and the address that failed.

## Corresponding Android API

`WebResourceError.getDescription()`.

## See also

- [`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md)
- [`errorCode`](errorcode.md)
