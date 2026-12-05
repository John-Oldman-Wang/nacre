---
type: reference
native: "android.webkit.WebResourceRequest#isForMainFrame"
---

# `WebContentsWillNavigateEvent`: `isMainFrame` property

The **`isMainFrame`** property says whether this navigation is a navigation of the whole web page.

## Value

A boolean. On an event the runtime fires, it is always `true`: a navigation inside an `<iframe>` doesn't fire `will-navigate`.

- Read-only. Assigning to it throws `TypeError`.
- When the event is created with [`new`](constructor.md) without it, it is `true`.

## Examples

```js
const event = new WebContentsWillNavigateEvent('will-navigate', { url: 'https://example.com/' });
console.log(event.isMainFrame);
```

**Result**: the console prints `true`.

## Corresponding Android API

`WebResourceRequest.isForMainFrame()`.

## See also

- [`WebContentsWillNavigateEvent`](../web-contents-will-navigate-event.md)
- [`will-navigate`](../web-contents/will-navigate-event.md)
