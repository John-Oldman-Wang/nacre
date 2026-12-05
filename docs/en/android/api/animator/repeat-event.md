---
type: reference
native: "android.animation.Animator$AnimatorListener#onAnimationRepeat"
---

# `Animator`: `repeat` event

The **`repeat`** event is dispatched when an animator finishes one pass and starts repeating the next.

## Syntax

```
animator.addEventListener('repeat', (event) => { })
```

## Event object

An [`Event`](../../../api/event.md). `target` is this animator. It cannot be canceled and carries no other data.

## When it is dispatched

- When [`repeatCount`](../value-animator/repeatcount.md) is greater than 0, it is dispatched once each time a repetition starts. With a `repeatCount` of 1, the events are `start`, `repeat`, `end` in order.
- With a `repeatCount` of `Infinity` it is dispatched continuously until [`cancel()`](cancel.md) is called.
- It is dispatched a little later.

## Examples

```js
const blink = new ValueAnimator({ values: [1, 0], duration: 200, repeatCount: 3 });
let rounds = 1;
blink.addEventListener('repeat', () => { rounds++; });
blink.addEventListener('end', () => { console.log('Played', rounds, 'passes'); });
blink.start();
```

**Result**: After about 800 ms the console prints `Played 4 passes`.

## Corresponding Android API

`Animator.AnimatorListener.onAnimationRepeat()`.

## See also

- [`repeatCount`](../value-animator/repeatcount.md), [`repeatMode`](../value-animator/repeatmode.md)
