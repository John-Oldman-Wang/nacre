---
type: reference
---

# `WebContentsDidNavigateEvent`

**`WebContentsDidNavigateEvent`** represents a web page switching to a new document.

The [`did-navigate`](web-contents/did-navigate-event.md) event of [`WebContents`](web-contents.md) is this class.

**Inheritance**: [`Event`](../../api/event.md) → `WebContentsDidNavigateEvent`

## Constructor

[`WebContentsDidNavigateEvent()`](web-contents-did-navigate-event/constructor.md)

Creates a `WebContentsDidNavigateEvent`. The runtime creates one itself when it fires `did-navigate`; app code can use it to build an event object and fire it with [`dispatchEvent()`](../../api/event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits the properties of [`Event`](../../api/event.md); the most commonly used are `type` and `target`. The properties below are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`url`](web-contents-did-navigate-event/url.md) <small>read-only</small> | The new address |
| [`httpResponseCode`](web-contents-did-navigate-event/httpresponsecode.md) <small>read-only</small> | The status code when the server replied with 400 or above, `null` otherwise |

These properties live on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include them, so read them one by one. See [Events with fields](../../api/event.md#events-with-fields).

## Events that use this class

| Object | Events |
| --- | --- |
| [`WebContents`](web-contents.md) | [`did-navigate`](web-contents/did-navigate-event.md) |

It can't be canceled.

## Examples

```js
/** @param {WebContents} contents */
function logPages(contents) {
  contents.addEventListener('did-navigate', (e) => {
    console.log(e instanceof WebContentsDidNavigateEvent, e.url, e.httpResponseCode);
  });
}
```

**Effect**: each time the web page switches to a new document, the console prints `true`, the new address, and the status code. For a page that loads normally, the status code is `null`.

## Corresponding Android API

There is no corresponding Java class. `url` comes from `WebViewClient.onPageStarted()`, and `httpResponseCode` comes from `WebResourceResponse.getStatusCode()` in `WebViewClient.onReceivedHttpError()` for the main document.

## See also

- [`did-navigate`](web-contents/did-navigate-event.md): when it is fired
- [`WebContents`](web-contents.md)
