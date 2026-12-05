---
type: reference
---

# `WebContentsConsoleMessageEvent()` constructor

The **`WebContentsConsoleMessageEvent()`** constructor creates a [`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md).

## Syntax

```
new WebContentsConsoleMessageEvent(type)
new WebContentsConsoleMessageEvent(type, { level, message, lineNumber, sourceId, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The runtime fires `'console-message'`.

**`options.level`**

Optional. Corresponds to [`level`](level.md). A string, converted with `String()`; `null` gives an empty string. When omitted, it is `'info'`. The runtime doesn't check that it is one of the four levels; the type definitions only allow `'info'`, `'warning'`, `'error'`, and `'debug'`.

**`options.message`**

Optional. Corresponds to [`message`](message.md). A string, converted with `String()`; `null` gives an empty string. When omitted, it is `''`.

**`options.lineNumber`**

Optional. Corresponds to [`lineNumber`](linenumber.md). An integer, converted with `Number()` and truncated toward zero. When omitted, it is `0`.

**`options.sourceId`**

Optional. Corresponds to [`sourceId`](sourceid.md). A string, converted with `String()`; `null` gives an empty string. When omitted, it is `''`.

**`options.cancelable`**

Optional. A boolean, converted by truthiness. When omitted, it is `false`.

When the whole options object is `null` or `undefined`, it is treated as an empty object; a member whose value is `undefined` is treated as not given.

### Return value

The new `WebContentsConsoleMessageEvent`.

### Exceptions

**`TypeError`**

- No event name is passed: `Failed to construct 'WebContentsConsoleMessageEvent': 1 argument required, but only 0 present.`
- `lineNumber` isn't a finite number after conversion: `WebContentsConsoleMessageEvent: init.lineNumber must be a finite number, got "abc"`, ending with the value that was passed in.
- It is called as a function, without `new`.

## Examples

```js
const event = new WebContentsConsoleMessageEvent('console-message', { level: 'warning', message: 'w', lineNumber: 3 });
console.log(event.level, event.message, event.lineNumber, event.sourceId === '');
console.log(new WebContentsConsoleMessageEvent('console-message').level);
```

**Result**: the console prints `warning w 3 true`, then `info`.

```js
const web = new WebView();
web.webContents.addEventListener('console-message', (e) => {
  console.log('Received:', e.message);
});
const result = web.webContents.dispatchEvent(new WebContentsConsoleMessageEvent('console-message', { level: 'error', message: 'Something went wrong' }));
console.log(result);
```

**Result**: the console prints `Received: Something went wrong`, then `true`. An event you fire yourself runs the listeners right away. The `WebView` doesn't need to be in an activity, and the web page itself isn't affected.

## Corresponding Android API

There is no corresponding system API. The runtime creates this event object in `WebChromeClient.onConsoleMessage()`, with the fields coming from the `ConsoleMessage` it receives.

## See also

- [`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md)
- [`console-message`](../web-contents/console-message-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): fire an event you created yourself
