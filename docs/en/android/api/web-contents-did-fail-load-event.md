---
type: reference
native: android.webkit.WebResourceError
---

# `WebContentsDidFailLoadEvent`

**`WebContentsDidFailLoadEvent`** represents the main document of a web page failing to load.

The [`did-fail-load`](web-contents/did-fail-load-event.md) event of [`WebContents`](web-contents.md) is this class.

**Inheritance**: [`Event`](../../api/event.md) → `WebContentsDidFailLoadEvent`

## Constructor

[`WebContentsDidFailLoadEvent()`](web-contents-did-fail-load-event/constructor.md)

Creates a `WebContentsDidFailLoadEvent`. The runtime creates one itself when it fires `did-fail-load`; app code can use it to build an event object and fire it with [`dispatchEvent()`](../../api/event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits the properties of [`Event`](../../api/event.md); the most commonly used are `type` and `target`. The properties below are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`errorCode`](web-contents-did-fail-load-event/errorcode.md) <small>read-only</small> | The system's error code |
| [`errorDescription`](web-contents-did-fail-load-event/errordescription.md) <small>read-only</small> | The description the system gives |
| [`validatedURL`](web-contents-did-fail-load-event/validatedurl.md) <small>read-only</small> | The address that failed to load |
| [`isMainFrame`](web-contents-did-fail-load-event/ismainframe.md) <small>read-only</small> | Always `true` |

These properties live on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include them, so read them one by one. See [Events with fields](../../api/event.md#events-with-fields).

## Events that use this class

| Object | Events |
| --- | --- |
| [`WebContents`](web-contents.md) | [`did-fail-load`](web-contents/did-fail-load-event.md) |

It can't be canceled.

## Examples

```js
/** @param {WebContents} contents */
function logFailures(contents) {
  contents.addEventListener('did-fail-load', (e) => {
    console.log('Load failed', e.errorCode, e.validatedURL, e.errorDescription);
  });
}
```

**Effect**: when `https://no-such-host.invalid/` is loaded, the console prints `Load failed -2 https://no-such-host.invalid/` and the description the system gives.

## Corresponding Android API

`WebViewClient.onReceivedError(WebView, WebResourceRequest, WebResourceError)`: `errorCode` is `WebResourceError.getErrorCode()`, `errorDescription` is `getDescription()`, and `validatedURL` is `WebResourceRequest.getUrl()`.

## See also

- [`did-fail-load`](web-contents/did-fail-load-event.md): when it is fired
- [`loadURL()`](web-contents/loadurl.md): how the `Promise` is rejected when loading fails
