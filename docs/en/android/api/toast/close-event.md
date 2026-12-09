---
type: reference
native: "android.widget.Toast$Callback#onToastHidden"
---

# `Toast`: `close` event

The **`close`** event is dispatched when the toast goes away from the screen: its time was up, or [`cancel()`](cancel.md) was called.

## Syntax

```
toast.addEventListener('close', (event) => { })
```

## Event object

An [`Event`](../event.md). `target` is this toast. It carries no other data and doesn't tell whether the time was up or `cancel()` took it away.

It cannot be canceled: `cancelable` is `false`, and `preventDefault()` has no effect.

## When it is dispatched

- The toast has shown for its [`duration`](duration.md), and the system takes it away.
- `cancel()` was called while the toast was showing.
- The runtime dispatches it on the next turn, not at the moment the system takes the toast away.
- Only a toast that got [`show`](show-event.md) gets `close`, one `close` per `show`. A toast taken out of the queue by `cancel()` while waiting, and a toast the system didn't take, get neither event.
- After `close`, [`show()`](show.md) can be called again.

## Examples

```js
const first = new Toast({ text: 'Step one done' });
first.addEventListener('close', () => {
  new Toast({ text: 'Starting step two' }).show();
});
first.show();
```

**Effect**: "Step one done" shows for about 2 seconds, and after it goes away "Starting step two" shows.

## Corresponding Android API

`Toast.Callback.onToastHidden()`, registered with `Toast.addCallback()`. In JS use `addEventListener('close', …)`.

## See also

- The [`show`](show-event.md) event: the toast appeared
- [`cancel()`](cancel.md)
