---
type: reference
native: "android.widget.Toast#cancel"
---

# `Toast`: `cancel()` method

The **`cancel()`** method takes away the toast if it is showing, or takes it out of the system's queue if it is still waiting.

## Syntax

```
cancel()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None.

## Description

- The toast is showing: it goes away right away, and [`close`](close-event.md) is dispatched afterward (measured on a Pixel 6: about 0.3 seconds from calling `cancel()` to receiving `close`). The next toast in the queue shows next.
- The toast is still waiting: it is taken out of the queue. It doesn't show, and neither [`show`](show-event.md) nor `close` is dispatched.
- [`show()`](show.md) hasn't been called, or the toast has already gone away: nothing happens, and nothing is thrown.
- After `cancel()`, `show()` can be called again to queue the toast again.

## Examples

```js
const uploading = new Toast({ text: 'Uploading', duration: 'long' });
uploading.addEventListener('close', () => {
  console.log('Went away');
});
uploading.show();
setTimeout(() => {
  uploading.cancel();
}, 1000);
```

**Effect**: "Uploading" shows for about 1 second and goes away, and the console prints `Went away`.

## Corresponding Android API

`Toast.cancel()`.

## See also

- [`show()`](show.md): hand it to the system to show
- The [`close`](close-event.md) event: the toast went away
