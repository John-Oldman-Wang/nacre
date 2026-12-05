---
type: reference
native: "android.animation.Animator$AnimatorPauseListener#onAnimationPause"
---

# `Animator`: `pause` event

The **`pause`** event is dispatched when an animator is paused by [`pause()`](pause.md).

## Syntax

```
animator.addEventListener('pause', (event) => { })
```

## Event object

An [`Event`](../../../api/event.md). `target` is this animator. It cannot be canceled and carries no other data.

## When it is dispatched

- It is dispatched a little later, after `pause()` is called while playing.
- When the listener runs, [`isPaused`](../value-animator/ispaused.md) is `true`, unless `resume()` has been called in between.

## Examples

```js
const slow = new ValueAnimator({ values: [0, 1], duration: 2000 });
slow.addEventListener('pause', () => { console.log('Paused at', slow.animatedValue); });
slow.start();
setTimeout(() => { slow.pause(); }, 500);
```

**Result**: After 0.5 seconds the console prints `Paused at` and the value at that moment (between 0 and 1).

## Corresponding Android API

`Animator.AnimatorPauseListener.onAnimationPause()`.

## See also

- The [`resume`](resume-event.md) event
