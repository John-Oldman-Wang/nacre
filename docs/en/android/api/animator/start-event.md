---
type: reference
native: "android.animation.Animator$AnimatorListener#onAnimationStart"
---

# `Animator`: `start` event

The **`start`** event is dispatched when a play of an animator starts.

## Syntax

```
animator.addEventListener('start', (event) => { })
```

## Event object

An [`Event`](../../../api/event.md). `target` is this animator. It cannot be canceled and carries no other data.

## When it is dispatched

- After a play is started by calling [`start()`](start.md) or [`reverse()`](../value-animator/reverse.md).
- When [`end()`](end.md) is called before it has started, it is dispatched once before `end`.
- It is dispatched after the line that made the call, not synchronously inside `start()`.
- It is dispatched once per play. Repetitions (`repeatCount` greater than 0) do not dispatch `start` again; they dispatch [`repeat`](repeat-event.md).

## Examples

```js
const move = new ValueAnimator({ values: [0, 1] });
move.addEventListener('start', () => { console.log('Started', move.isStarted); });
move.start();
```

**Result**: The console prints `Started true`.

## Corresponding Android API

`Animator.AnimatorListener.onAnimationStart()`.

## See also

- The [`end`](end-event.md) event
- [Order of events](../animator.md#order-of-events)
