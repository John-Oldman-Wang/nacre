---
type: reference
native: "android.webkit.ConsoleMessage#sourceId"
---

# `WebContentsConsoleMessageEvent`: `sourceId` property

The **`sourceId`** property is the script file or web page in which the web page called `console`.

## Value

A string, usually the address of the script file or web page.

- Read-only. Assigning to it throws `TypeError`.
- When the system can't provide it, it is `''`.
- When the event is created with [`new`](constructor.md) without it, it is `''`.

## Examples

```js
/** @param {WebContents} contents */
function ignoreThirdParty(contents) {
  contents.addEventListener('console-message', (e) => {
    if (e.sourceId.startsWith('https://my.app/')) console.log('[web page]', e.message);
  });
}
```

**Effect**: only messages written by scripts under `https://my.app/` are forwarded to the app's console; those from other origins are ignored.

## Corresponding Android API

`ConsoleMessage.sourceId()`, with `null` becoming `''`.

## See also

- [`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md)
- [`lineNumber`](linenumber.md)
