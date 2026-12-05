---
type: reference
native: "android.animation.Animator$AnimatorListener#onAnimationEnd"
---

# `Animator`: `end` event

The **`end`** event is dispatched when a play of an animator ends, whether it reached the end, jumped to the end, or was canceled.

## Syntax

```
animator.addEventListener('end', (event) => { })
```

## Event object

An [`Event`](../../../api/event.md). `target` is this animator. It cannot be canceled and carries no other data.

## When it is dispatched

- It played to the end (including all the repetitions).
- [`end()`](end.md) was called.
- [`cancel()`](cancel.md) was called: [`cancel`](cancel-event.md) is dispatched first, then `end`.
- The target view of an `ObjectAnimator` left its activity while playing (removed from the tree, or the activity was destroyed): `cancel` is dispatched first, then `end`.
- With a [`repeatCount`](../value-animator/repeatcount.md) of `Infinity` it is never dispatched unless canceled.
- It is dispatched a little later. When the listener runs, [`isRunning`](../value-animator/isrunning.md) is already `false`.

An animator can play many times, and `end` is dispatched once when each play ends. To do something only at the next end, pass `{ once: true }` when adding the listener.

At each `end` of an `ObjectAnimator`, the value of that property on the target view as read in JS already matches: the end value if it played to the end, the value at the moment of cancellation if it was canceled.

## Examples

```js
const grow = new ValueAnimator({ values: [0, 1], duration: 300 });
grow.addEventListener('cancel', () => { console.log('Canceled'); });
grow.addEventListener('end', () => { console.log('Ended', grow.animatedValue); }, { once: true });
grow.start();
```

**Result**: After 300 ms the console prints `Ended 1`. If `grow.cancel()` is called while playing, it prints `Canceled` first, then `Ended` and the value where it stopped.

## Corresponding Android API

`Animator.AnimatorListener.onAnimationEnd()`.

## See also

- The [`cancel`](cancel-event.md) event: tell whether it was canceled
- [Order of events](../animator.md#order-of-events)
