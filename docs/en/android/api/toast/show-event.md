---
type: reference
native: "android.widget.Toast$Callback#onToastShown"
---

# `Toast`: `show` event

The **`show`** event is dispatched when the toast appears on screen.

## Syntax

```
toast.addEventListener('show', (event) => { })
```

## Event object

An [`Event`](../event.md). `target` is this toast, and it carries no other data.

It cannot be canceled: `cancelable` is `false`, and `preventDefault()` has no effect.

## When it is dispatched

- [`show()`](show.md) was called, the toast's turn came, and it appeared on screen. The runtime dispatches it on the next turn, not at the moment the system shows it.
- Once per showing. After the toast has gone away, another `show()` dispatches it again.
- Calling `show()` again while the toast is waiting or showing doesn't dispatch it again.
- It is not dispatched for a toast taken out of the queue by [`cancel()`](cancel.md) while waiting, or for a toast the system didn't take.
- A toast that got `show` always gets [`close`](close-event.md) when it goes away.

## Examples

```js
const synced = new Toast({ text: 'Synced' });
synced.addEventListener('show', (event) => {
  console.log('Appeared', event.target === synced);
});
synced.show();
```

**Result**: When the toast appears on screen, the console prints `Appeared true`.

## Corresponding Android API

`Toast.Callback.onToastShown()`, registered with `Toast.addCallback()`. In JS use `addEventListener('show', …)`.

## See also

- The [`close`](close-event.md) event: the toast went away
- [`show()`](show.md)
