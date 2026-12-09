---
type: reference
native: UIViewPropertyAnimator.running
---

# `UIViewPropertyAnimator`: `isRunning` property

The **`isRunning`** property says whether the animation is moving right now.

## Value

A boolean.

| Value | Meaning |
| --- | --- |
| `true` | Moving: the views are changing |
| `false` | Not moving: paused, stopped, or not animating |

- Read-only. Assigning to it throws `TypeError` (measured).
- Defaults to `false` (measured).
- It is `true` after [`startAnimation()`](startanimation.md), and `false` after [`pauseAnimation()`](pauseanimation.md), when [`state`](state.md) is still `'active'` (measured).
- When it changes, [`runningchange`](runningchange-event.md) fires.

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(1, {
  animations() { box.alpha = 0; },
});
animator.startAnimation();
console.log(animator.isRunning);
animator.pauseAnimation();
console.log(animator.isRunning, animator.state);
```

**Result**: Prints `true`, then `false active`.

## Corresponding iOS API

`UIViewAnimating.running` (the ObjC getter is `isRunning`).

## See also

- [`runningchange`](runningchange-event.md)
- [`state`](state.md)
