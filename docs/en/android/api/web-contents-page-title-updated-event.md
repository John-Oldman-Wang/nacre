---
type: reference
---

# `WebContentsPageTitleUpdatedEvent`

**`WebContentsPageTitleUpdatedEvent`** represents the title of a web page changing.

The [`page-title-updated`](web-contents/page-title-updated-event.md) event of [`WebContents`](web-contents.md) is this class.

**Inheritance**: [`Event`](../../api/event.md) → `WebContentsPageTitleUpdatedEvent`

## Constructor

[`WebContentsPageTitleUpdatedEvent()`](web-contents-page-title-updated-event/constructor.md)

Creates a `WebContentsPageTitleUpdatedEvent`. The runtime creates one itself when it fires `page-title-updated`; app code can use it to build an event object and fire it with [`dispatchEvent()`](../../api/event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits the properties of [`Event`](../../api/event.md); the most commonly used are `type` and `target`.

| Property | Description |
| --- | --- |
| [`title`](web-contents-page-title-updated-event/title.md) <small>read-only</small> | The new title |

This property lives on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include it. See [Events with fields](../../api/event.md#events-with-fields).

## Events that use this class

| Object | Events |
| --- | --- |
| [`WebContents`](web-contents.md) | [`page-title-updated`](web-contents/page-title-updated-event.md) |

It can't be canceled.

## Examples

```js
/** @param {WebContents} contents */
function logTitles(contents) {
  contents.addEventListener('page-title-updated', (e) => {
    console.log(e instanceof WebContentsPageTitleUpdatedEvent, e.title);
  });
}
```

**Effect**: each time the title of the web page changes, the console prints `true` and the new title.

## Corresponding Android API

There is no corresponding Java class. `title` comes from the second parameter of `WebChromeClient.onReceivedTitle(WebView, String)`, with `null` becoming `''`.

## See also

- [`page-title-updated`](web-contents/page-title-updated-event.md): when it is fired
- [`getTitle()`](web-contents/gettitle.md)
