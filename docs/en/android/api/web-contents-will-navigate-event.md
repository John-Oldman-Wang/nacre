---
type: reference
native: android.webkit.WebResourceRequest
---

# `WebContentsWillNavigateEvent`

**`WebContentsWillNavigateEvent`** represents the web page starting a navigation by itself, before the navigation begins.

The [`will-navigate`](web-contents/will-navigate-event.md) event of [`WebContents`](web-contents.md) is this class. If a listener calls `preventDefault()`, the web page stays where it is.

**Inheritance**: [`Event`](../../api/event.md) → `WebContentsWillNavigateEvent`

## Constructor

[`WebContentsWillNavigateEvent()`](web-contents-will-navigate-event/constructor.md)

Creates a `WebContentsWillNavigateEvent`. The runtime creates one itself when it fires `will-navigate`; app code can use it to build an event object and fire it with [`dispatchEvent()`](../../api/event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits the properties of [`Event`](../../api/event.md); the most commonly used are `type`, `target`, and `defaultPrevented`. The properties below are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`url`](web-contents-will-navigate-event/url.md) <small>read-only</small> | The address it is going to |
| [`hasGesture`](web-contents-will-navigate-event/hasgesture.md) <small>read-only</small> | Whether it was caused by a user tap |
| [`isMainFrame`](web-contents-will-navigate-event/ismainframe.md) <small>read-only</small> | Always `true` |

These properties live on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include them, so read them one by one. See [Events with fields](../../api/event.md#events-with-fields).

## Events that use this class

| Object | Events |
| --- | --- |
| [`WebContents`](web-contents.md) | [`will-navigate`](web-contents/will-navigate-event.md) |

It can be canceled: on an event the runtime fires, `cancelable` is `true`. Whether to allow the navigation is decided the moment the listener returns, so calling `preventDefault()` after an `await` has no effect.

## Examples

```js
/** @param {WebContents} contents */
function logNavigations(contents) {
  contents.addEventListener('will-navigate', (e) => {
    console.log(e instanceof WebContentsWillNavigateEvent, e.hasGesture, e.url);
    if (e.url.startsWith('tel:')) e.preventDefault();
  });
}
```

**Effect**: each time the web page starts a navigation by itself, the console prints `true`, whether the user tapped, and the address it is going to. `tel:` links are blocked.

## Corresponding Android API

The `WebResourceRequest` of `WebViewClient.shouldOverrideUrlLoading(WebView, WebResourceRequest)`: `url` is `getUrl()`, `hasGesture` is `hasGesture()`, and `isMainFrame` is `isForMainFrame()`. Returning `true` corresponds to `e.preventDefault()`.

## See also

- [`will-navigate`](web-contents/will-navigate-event.md): when it is fired
- [`WebContents`](web-contents.md)
