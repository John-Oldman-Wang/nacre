---
type: reference
native: "android.view.View#setOnLongClickListener"
---

# `View`: `longclick` event

The **`longclick`** event is dispatched when the user long-presses a view: a finger is held on the view without moving for longer than [`ViewConfiguration.longPressTimeout`](../view-configuration/longpresstimeout.md).

## Syntax

```
view.addEventListener('longclick', (event) => { })
```

## Event object

A plain `Event`, with no fields besides `type` and `target`, and no position of the finger. `target` is the view that was long-pressed.

It can't be canceled: `cancelable` is `false` and `preventDefault()` has no effect.

To know the position of the finger, listen to [`touchstart`](touchstart-event.md).

## When it is dispatched

- When the user long-presses a view, it is dispatched while the finger is still down, without waiting for release. A single long press dispatches it only once.
- After `longclick` has been dispatched, releasing doesn't dispatch [`click`](click-event.md).
- When the listener runs, the finger is still down: reading [`isPressed`](ispressed.md) gives `true`.
- A view with a `longclick` listener can be long-pressed: even if [`isLongClickable`](islongclickable.md) is written `false`.
- It is dispatched once when code calls [`performLongClick()`](performlongclick.md).
- After the system recognizes a long press, the runtime dispatches it on the next turn, not at the moment the system handles the touch.

The view has to be on an activity to receive it. You can add listeners while the view is free, and it starts receiving once the view is put in an activity; if it is taken out and put back, the listener is still there.

## Examples

```js
const message = new TextView();
message.text = 'A message';
message.addEventListener('click', () => console.log('Open'));
message.addEventListener('longclick', () => console.log('Show the menu'));
```

**Effect**: After `message` is put in an activity, tapping once prints `Open`; holding it down prints `Show the menu` after a while, and releasing doesn't print `Open` any more. On a Pixel 6 (Android 17), the long press time limit is 400 milliseconds.

## Corresponding Android API

`View.setOnLongClickListener(View.OnLongClickListener)`. Java's listener has to return `true` to say it handled the event; here having a listener counts as handling it, so there is no `click` after release. Adding a listener doesn't change the `isLongClickable` you read.

## See also

- [`click` event](click-event.md)
- [`performLongClick()`](performlongclick.md)
- [`GestureDetector`: `longpress` event](../gesture-detector/longpress-event.md): recognize a long press in a detector
- [Responding to touch and gestures](../../guides/touch.md#taps-and-long-presses)
