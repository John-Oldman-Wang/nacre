---
type: reference
native: android.webkit.ConsoleMessage
---

# `WebContentsConsoleMessageEvent`

**`WebContentsConsoleMessageEvent`** represents a message the web page wrote to the console, or an exception in the page that wasn't caught.

The [`console-message`](web-contents/console-message-event.md) event of [`WebContents`](web-contents.md) is this class.

**Inheritance**: [`Event`](../../api/event.md) → `WebContentsConsoleMessageEvent`

## Constructor

[`WebContentsConsoleMessageEvent()`](web-contents-console-message-event/constructor.md)

Creates a `WebContentsConsoleMessageEvent`. The runtime creates one itself when it fires `console-message`; app code can use it to build an event object and fire it with [`dispatchEvent()`](../../api/event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits the properties of [`Event`](../../api/event.md); the most commonly used are `type` and `target`. The properties below are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`level`](web-contents-console-message-event/level.md) <small>read-only</small> | The level: `'info'`, `'warning'`, `'error'`, or `'debug'` |
| [`message`](web-contents-console-message-event/message.md) <small>read-only</small> | The content that was written |
| [`lineNumber`](web-contents-console-message-event/linenumber.md) <small>read-only</small> | The line it was called from |
| [`sourceId`](web-contents-console-message-event/sourceid.md) <small>read-only</small> | The script file or web page it was called from |

These properties live on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include them, so read them one by one. See [Events with fields](../../api/event.md#events-with-fields).

## Events that use this class

| Object | Events |
| --- | --- |
| [`WebContents`](web-contents.md) | [`console-message`](web-contents/console-message-event.md) |

It can't be canceled.

## Examples

```js
/** @param {WebContents} contents */
function logPageConsole(contents) {
  contents.addEventListener('console-message', (e) => {
    console.log('[web page ' + e.level + ']', e.message);
  });
}
```

**Effect**: when the web page runs `console.warn("w")`, the app's console prints `[web page warning] w`.

## Corresponding Android API

`android.webkit.ConsoleMessage`, the one `WebChromeClient.onConsoleMessage()` receives: `level` comes from `messageLevel()`, `message` is `message()`, `lineNumber` is `lineNumber()`, and `sourceId` is `sourceId()`.

## See also

- [`console-message`](web-contents/console-message-event.md): when it is fired
