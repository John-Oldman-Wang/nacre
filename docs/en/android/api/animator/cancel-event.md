---
type: reference
native: "android.animation.Animator$AnimatorListener#onAnimationCancel"
---

# `Animator`: `cancel` event

The **`cancel`** event is dispatched when a play of an animator is canceled, followed immediately by [`end`](end-event.md).

## Syntax

```
animator.addEventListener('cancel', (event) => { })
```

## Event object

An [`Event`](../../../api/event.md). `target` is this animator. It cannot be canceled and carries no other data.

## When it is dispatched

- [`cancel()`](cancel.md) was called while playing.
- The target view of an `ObjectAnimator` left its activity while playing: it was removed from the tree, or the activity was destroyed.
- It is dispatched a little later, always before the `end` of the same play.
- Jumping to the end with [`end()`](end.md) does not dispatch it.

## Examples

```js
const hold = new ValueAnimator({ values: [0, 1], duration: 2000 });
let cancelled = false;
hold.addEventListener('cancel', () => { cancelled = true; });
hold.addEventListener('end', () => {
  console.log(cancelled ? 'Canceled' : 'Finished');
  cancelled = false;
});
hold.start();
setTimeout(() => { hold.cancel(); }, 500);
```

**Result**: After 0.5 seconds the console prints `Canceled`.

## Corresponding Android API

`Animator.AnimatorListener.onAnimationCancel()`.

## See also

- The [`end`](end-event.md) event
