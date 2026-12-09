---
type: reference
native: window unhandledrejection event
---

# `Application`: `unhandledrejection` event

The **`unhandledrejection`** event is dispatched when a `Promise` is rejected and has no handler attached. The runtime itself dispatches it; it doesn't come from the system.

## Syntax

```
application.addEventListener('unhandledrejection', (event) => { })
```

## Event object

[`PromiseRejectionEvent`](../promise-rejection-event.md):

| Field | Type | Meaning |
| --- | --- | --- |
| [`promise`](../promise-rejection-event/promise.md) | `Promise` | The `Promise` that was rejected |
| [`reason`](../promise-rejection-event/reason.md) | `unknown` | The reason for the rejection |

`target` is `application`. `cancelable` is `true`: calling `preventDefault()` makes the runtime stop printing the default error log.

## When it is dispatched

- It is dispatched when a `Promise` is rejected and, by the time the runtime checks, still has no handler attached (`.catch()`, the second argument of `.then()`, `await`). It isn't dispatched if the handler was attached at the same time as the rejection.
- An exception thrown in an `async` function, where the caller has neither `await` nor `.catch()`, comes here.
- If a handler is attached after the report, the runtime dispatches [`rejectionhandled`](rejectionhandled-event.md) as well.
- When no listener calls `preventDefault()`, the runtime prints an error-level log that begins with `Uncaught (in promise)`, followed by the reason for the rejection.

## Examples

```js
application.addEventListener('unhandledrejection', (e) => {
  console.log('Unhandled rejection', String(e.reason));
  e.preventDefault();
});

Promise.reject(new Error('A rejection nobody handles'));
```

**Result**

- The console prints `Unhandled rejection Error: A rejection nobody handles`.
- Because `preventDefault()` was called, the runtime doesn't print the default error log.

## Corresponding Android API

There is no corresponding system API. It corresponds to the `unhandledrejection` event on `window` in browsers.

## See also

- [Handle errors in one place](../../guides/handle-errors.md)
- [`PromiseRejectionEvent`](../promise-rejection-event.md)
- [`rejectionhandled`](rejectionhandled-event.md): handled after being reported
- [`error`](error-event.md): exceptions that aren't caught
