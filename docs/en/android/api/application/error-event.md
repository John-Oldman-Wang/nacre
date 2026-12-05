---
type: reference
native: window error event
---

# `Application`: `error` event

The **`error`** event is dispatched when an exception isn't caught. The runtime itself dispatches it; it doesn't come from the system.

## Syntax

```
application.addEventListener('error', (event) => { })
```

## Event object

[`ErrorEvent`](../../../api/error-event.md):

| Field | Type | Meaning |
| --- | --- | --- |
| [`message`](../../../api/error-event/message.md) | string | A short text describing the error |
| [`error`](../../../api/error-event/error.md) | `unknown` | The value that was thrown |
| [`filename`](../../../api/error-event/filename.md) | string | The name of the script where the error occurred, `'main.js'` |
| [`lineno`](../../../api/error-event/lineno.md) | number | The line number where the error occurred |

`target` is `application`. `cancelable` is `true`: calling `preventDefault()` makes the runtime stop printing the default error log.

## When it is dispatched

- It is dispatched when an exception occurs at the top level of `main.js`, in a timer callback, or in an event listener callback (including the `activitycreate` callback and click callbacks) and isn't caught by `try` / `catch`. The cases in timer callbacks and listener callbacks have been verified on a device.
- When an event listener throws, `error` is dispatched immediately, the other listeners of the same event still run, and the code that called `dispatchEvent()` doesn't receive the exception.
- An exception thrown by an `error` listener itself doesn't dispatch `error` again.
- A `Promise` rejection doesn't come here; it goes to [`unhandledrejection`](unhandledrejection-event.md).
- When no listener calls `preventDefault()`, the runtime prints a log starting with `Uncaught` at the `console.error` level. Calling it cancels only this log: the exception has already happened, and the interrupted code doesn't resume.

## Examples

```js
application.addEventListener('error', (e) => {
  console.log('Where it happened', e.filename, e.lineno);
  console.log('Is it an Error object', e.error instanceof Error);
  e.preventDefault();
});

setTimeout(() => {
  throw new Error('An exception nobody catches');
}, 0);
```

**Result**

- The console prints `Where it happened main.js` followed by the line number of the `throw` line.
- The console prints `Is it an Error object true`.
- Because `preventDefault()` was called, the runtime doesn't print the default error log.

> **Note**: Put the listener at the very top of `main.js`. It can't receive exceptions thrown by top-level code that comes before it.

## Corresponding Android API

There is no corresponding system API. It corresponds to the `error` event on `window` in browsers. An exception that isn't caught in JS doesn't make the app quit, whereas an exception that isn't caught in Java does.

## See also

- [Handle errors in one place](../../guides/handle-errors.md)
- [`ErrorEvent`](../../../api/error-event.md)
- [An unhandled exception doesn't make the app quit](../application.md#an-unhandled-exception-doesnt-make-the-app-quit)
