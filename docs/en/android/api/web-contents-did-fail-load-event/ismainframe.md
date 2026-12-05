---
type: reference
native: "android.webkit.WebResourceRequest#isForMainFrame"
---

# `WebContentsDidFailLoadEvent`: `isMainFrame` property

The **`isMainFrame`** property says whether what failed is the main document of the whole web page.

## Value

A boolean. On an event the runtime fires, it is always `true`: a failure to load a subresource such as an image or script, or an `<iframe>`, doesn't fire `did-fail-load`.

- Read-only. Assigning to it throws `TypeError`.
- When the event is created with [`new`](constructor.md) without it, it is `true`.

## Examples

```js
const event = new WebContentsDidFailLoadEvent('did-fail-load', { errorCode: -2 });
console.log(event.isMainFrame);
```

**Result**: the console prints `true`.

## Corresponding Android API

`WebResourceRequest.isForMainFrame()`.

## See also

- [`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md)
- [`did-fail-load`](../web-contents/did-fail-load-event.md)
