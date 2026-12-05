---
type: reference
native: "android.webkit.WebChromeClient#onConsoleMessage"
---

# `WebContents`: `console-message` event

The **`console-message`** event is dispatched when the web page calls a `console` method, or when an exception in the web page isn't caught.

## Syntax

```
contents.addEventListener('console-message', (event) => {})
```

## Event object

[`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md), which has four fields besides `type` and `target`:

| Field | Type | Meaning |
| --- | --- | --- |
| [`level`](../web-contents-console-message-event/level.md) | string | `'info'`, `'warning'`, `'error'`, `'debug'` |
| [`message`](../web-contents-console-message-event/message.md) | string | The text that was output; multiple arguments are joined with spaces |
| [`lineNumber`](../web-contents-console-message-event/linenumber.md) | number | The line it was called from |
| [`sourceId`](../web-contents-console-message-event/sourceid.md) | string | The script file or web page it was called from |

It can't be canceled.

## When it is dispatched

| In the web page | `level` |
| --- | --- |
| `console.log()` | `'info'` |
| `console.warn()` | `'warning'` |
| `console.error()` | `'error'` |
| `console.debug()` | `'info'` (on a Pixel 6, Android 17) |
| An uncaught exception | `'error'`, with the exception's description in `message` |

The web page's `console` output doesn't show up in the app's log by itself. To see it, listen for this event.

## Examples

```js
/** @param {WebContents} contents */
function forwardConsole(contents) {
  contents.addEventListener('console-message', (e) => {
    if (e.level === 'error') console.error('[web page]', e.message, e.sourceId + ':' + e.lineNumber);
    else console.log('[web page]', e.message);
  });
}
```

**Effect**: When the web page runs `console.log("hello", 1)`, the app's console prints `[web page] hello 1`. An error in the web page is printed as an error together with its file and line number.

## Corresponding Android API

`WebChromeClient.onConsoleMessage(ConsoleMessage)`. The runtime returns `true`, so the system no longer writes it to the log. The event name follows Electron's `console-message`.

## See also

- [`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md)
