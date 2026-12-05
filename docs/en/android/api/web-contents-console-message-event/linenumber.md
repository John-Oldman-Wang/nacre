---
type: reference
native: "android.webkit.ConsoleMessage#lineNumber"
---

# `WebContentsConsoleMessageEvent`: `lineNumber` property

The **`lineNumber`** property is the line on which the web page called `console`, or on which the exception was thrown.

## Value

An integer, the line number.

- Read-only. Assigning to it throws `TypeError`.
- Read it together with [`sourceId`](sourceid.md): it is the line number in that file.
- When the event is created with [`new`](constructor.md) without it, it is `0`.

## Examples

```js
/** @param {WebContents} contents */
function logWhere(contents) {
  contents.addEventListener('console-message', (e) => {
    if (e.level === 'error') console.error(e.message, '@', e.sourceId + ':' + e.lineNumber);
  });
}
```

**Effect**: when the web page reports an error, the console prints the description of the error and the file and line it came from.

## Corresponding Android API

`ConsoleMessage.lineNumber()`.

## See also

- [`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md)
- [`sourceId`](sourceid.md)
