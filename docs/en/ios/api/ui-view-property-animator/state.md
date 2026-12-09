---
type: reference
native: UIViewPropertyAnimator.state
---

# `UIViewPropertyAnimator`: `state` property

The **`state`** property says which state the animation is in.

## Value

A string, one of the three below:

| Value | Meaning |
| --- | --- |
| `'inactive'` | Not animating. This is the value right after creation, after the animation ends, and after `stopAnimation(true)` |
| `'active'` | Animating: moving, or paused. This is the value after [`startAnimation()`](startanimation.md), [`pauseAnimation()`](pauseanimation.md), and writing [`fractionComplete`](fractioncomplete.md) |
| `'stopped'` | Stopped, waiting for [`finishAnimationAtPosition()`](finishanimationatposition.md) to decide where the views stop. This is the value after `stopAnimation(false)` |

- Read-only. Assigning to it throws `TypeError` (measured).
- Defaults to `'inactive'` (measured).
- It changes right away with the calls above (measured). When the animation finishes playing on its own, it goes back to `'inactive'`, and [`finish`](finish-event.md) fires at the same time.

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.3, {
  animations() { box.alpha = 0; },
});
console.log(animator.state);
animator.startAnimation();
console.log(animator.state);
animator.stopAnimation(false);
console.log(animator.state);
```

**Result**: Prints `inactive`, `active`, and `stopped` in turn.

## Corresponding iOS API

`UIViewAnimating.state`. `UIViewAnimatingStateInactive` is written `'inactive'`, `UIViewAnimatingStateActive` is written `'active'`, and `UIViewAnimatingStateStopped` is written `'stopped'`.

## See also

- [Three states](../ui-view-property-animator.md#three-states)
- [`isRunning`](isrunning.md): tells moving and paused apart within `'active'`
