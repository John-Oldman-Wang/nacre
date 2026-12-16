---
type: reference
native: WebContentsNewWindowEvent
---

# `WebContentsNewWindowEvent`

**`WebContentsNewWindowEvent`** represents a request by the web page to open a new window (such as `window.open()` or `target="_blank"`).

The [`new-window`](web-contents/new-window-event.md) event of [`WebContents`](web-contents.md) is this class. The system doesn't open a new window on its own; the current page stays put and the app decides what to do with `url`.

**Inheritance**: [`Event`](event.md) → `WebContentsNewWindowEvent`

## Constructor

[`WebContentsNewWindowEvent()`](web-contents-new-window-event/constructor.md)

Creates a `WebContentsNewWindowEvent`. The runtime creates one itself when it fires [`new-window`](web-contents/new-window-event.md); app code can use it to build an event object and fire it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits the properties of [`Event`](event.md); the most commonly used are `type` and `target`. The properties below are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`url`](web-contents-new-window-event/url.md) <small>read-only</small> | The URL requested to open |
| [`isMainFrame`](web-contents-new-window-event/ismainframe.md) <small>read-only</small> | Whether the source frame is the main frame |
| [`navigationType`](web-contents-new-window-event/navigationtype.md) <small>read-only</small> | What caused this request |

These properties live on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Events that use this class

| Object | Events |
| --- | --- |
| [`WebContents`](web-contents.md) | [`new-window`](web-contents/new-window-event.md) |

Not cancelable: `cancelable` is `false`. The system always leaves the original page in place.

## Examples

```js
const contents = new WebView().webContents;
contents.addEventListener('new-window', (e) => {
  console.log(e instanceof WebContentsNewWindowEvent, e.navigationType, e.url);
  if (e.url.startsWith('https://')) {
    contents.loadURL(e.url);
  }
});
```

**Effect**: each time the page requests opening a new window, prints `true`, the cause, and the URL; `https://` URLs are loaded in the current `WebView` instead.

## Corresponding iOS API

There is no corresponding system API. The event name follows common WebView conventions and wraps `WKUIDelegate`'s `webView:createWebViewWithConfiguration:forNavigationAction:windowFeatures:`.

## See also

- [`new-window`](web-contents/new-window-event.md): when it fires
- [`WebContents`](web-contents.md)
