---
type: reference
---

# `WebContentsPreloadErrorEvent`

**`WebContentsPreloadErrorEvent`** represents the web page's preload script throwing an exception while it ran.

The [`preload-error`](web-contents/preload-error-event.md) event of [`WebContents`](web-contents.md) is this class.

**Inheritance**: [`Event`](../../api/event.md) → `WebContentsPreloadErrorEvent`

## Constructor

[`WebContentsPreloadErrorEvent()`](web-contents-preload-error-event/constructor.md)

Creates a `WebContentsPreloadErrorEvent`. The runtime creates one itself when it fires `preload-error`; app code can use it to build an event object and fire it with [`dispatchEvent()`](../../api/event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits the properties of [`Event`](../../api/event.md); the most commonly used are `type` and `target`. The properties below are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`preloadPath`](web-contents-preload-error-event/preloadpath.md) <small>read-only</small> | The path of the preload script |
| [`error`](web-contents-preload-error-event/error.md) <small>read-only</small> | The error that was thrown |

These properties live on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include them, so read them one by one. See [Events with fields](../../api/event.md#events-with-fields).

## Events that use this class

| Object | Events |
| --- | --- |
| [`WebContents`](web-contents.md) | [`preload-error`](web-contents/preload-error-event.md) |

It can't be canceled.

## Examples

```js
/** @param {WebContents} contents */
function logPreloadErrors(contents) {
  contents.addEventListener('preload-error', (e) => {
    console.log(e instanceof WebContentsPreloadErrorEvent, e.preloadPath, e.error.message);
  });
}
```

**Effect**: when the preload script `web/preload.js` contains `throw new Error("broken")`, each time the web page loads, the console prints `true web/preload.js Error: broken`.

## Corresponding Android API

There is no corresponding Java class. The preload script runs in the web page; the runtime catches the exception it throws inside the page and hands it back to the app.

## See also

- [`preload-error`](web-contents/preload-error-event.md): when it is fired
- [Preload scripts](web-view.md#preload-scripts)
