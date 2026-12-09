---
type: reference
native: UIViewPropertyAnimator.fractionComplete
---

# `UIViewPropertyAnimator`: `fractionComplete` property

The **`fractionComplete`** property is the animation's progress: 0 is the start, and 1 is the end. Writing it while the animation is paused jumps the views to that progress.

## Value

A number, a ratio from 0 to 1.

- Readable and writable.
- Defaults to 0 (measured).
- While the animation is moving, it changes every frame, with no event. To read it every frame, use [`CADisplayLink`](../ca-display-link.md).
- A value written while paused reads back (measured). [`scrubsLinearly`](scrubslinearly.md) determines whether the views' appearance at that progress is computed along a straight line or along the timing curve.
- Writing it before the animation has started ([`state`](state.md) is `'inactive'`) puts the animation into `'active'`, paused at that progress, and `animations` runs during that assignment. This comes from iOS's definition and is **not verified in the simulator**; the acceptance tests call [`pauseAnimation()`](pauseanimation.md) first and then write it.
- The effect of writing it while the animation is moving is **not verified in the simulator**. To scrub the progress, pause first.

### Invalid values

- It doesn't convert to a finite number: throws `TypeError`: `fractionComplete must be a finite number, got "abc"`.
- The system refuses the write (for example when [`isInterruptible`](isinterruptible.md) is `false`): throws a [`DOMException`](../dom-exception.md) whose `name` is `'InvalidStateError'`, with the message `fractionComplete: the system refused (…)`, with the reason the system gave in the parentheses. **Not verified in the simulator.**

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(1, {
  curve: 'linear',
  animations() { box.alpha = 0; },
});
animator.pauseAnimation();
animator.fractionComplete = 0.5;
console.log(animator.fractionComplete);
```

**Effect**: The console prints `0.5`, and the square stops half transparent.

For the complete code to scrub the progress with a finger, see the guide [Making an interruptible animation](../../guides/interruptible-animations.md).

## Corresponding iOS API

`UIViewAnimating.fractionComplete`.

## See also

- [`pauseAnimation()`](pauseanimation.md)
- [`scrubsLinearly`](scrubslinearly.md)
- [`continueAnimationWithTimingParameters()`](continueanimationwithtimingparameters.md): continues playing after scrubbing
