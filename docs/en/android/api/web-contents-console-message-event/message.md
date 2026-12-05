---
type: reference
native: "android.webkit.ConsoleMessage#message"
---

# `WebContentsConsoleMessageEvent`: `message` property

The **`message`** property is the content the web page wrote.

## Value

A string.

- Read-only. Assigning to it throws `TypeError`.
- When the page passes several arguments, they are joined with spaces: `console.log("hello", 1)` gives `'hello 1'`.
- For an uncaught exception, it is the system's description of it, which contains the exception's `message`.
- When the event is created with [`new`](constructor.md) without it, it is `''`.

## Examples

```js
/** @param {WebContents} contents */
function forward(contents) {
  contents.addEventListener('console-message', (e) => {
    console.log('[web page]', e.message);
  });
}
```

**Effect**: when the web page runs `console.log("hello", 1)`, the app's console prints `[web page] hello 1`.

## Corresponding Android API

`ConsoleMessage.message()`, with `null` becoming `''`.

## See also

- [`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md)
- [`console-message`](../web-contents/console-message-event.md)
