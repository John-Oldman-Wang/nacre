---
type: reference
native: "android.animation.Animator$AnimatorPauseListener#onAnimationResume"
---

# `Animator`: `resume` event

The **`resume`** event is dispatched when a paused animator continues playing because of [`resume()`](resume.md).

## Syntax

```
animator.addEventListener('resume', (event) => { })
```

## Event object

An [`Event`](../../../api/event.md). `target` is this animator. It cannot be canceled and carries no other data.

## When it is dispatched

- It is dispatched a little later, after `resume()` is called while paused. Pausing and resuming dispatch [`pause`](pause-event.md) and `resume` in that order.

## Examples

```js
const slow = new ValueAnimator({ values: [0, 1], duration: 2000 });
slow.addEventListener('resume', () => { console.log('Resumed'); });
slow.start();
setTimeout(() => { slow.pause(); }, 500);
setTimeout(() => { slow.resume(); }, 1000);
```

**Result**: After 1 second the console prints `Resumed`.

## Corresponding Android API

`Animator.AnimatorPauseListener.onAnimationResume()`.

## See also

- The [`pause`](pause-event.md) event
