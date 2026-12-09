---
type: reference
native: UIViewPropertyAnimator.duration
---

# `UIViewPropertyAnimator`: `duration` property

The **`duration`** property is the length of the animation.

## Value

A number, in seconds.

- Read-only. Assigning to it throws `TypeError` (measured).
- The value is the duration given at creation (measured), and doesn't change afterward.

## Examples

```js
const animator = new UIViewPropertyAnimator(0.4);
console.log(animator.duration);
```

**Result**: Prints `0.4`.

## Corresponding iOS API

`UIViewPropertyAnimator.duration`.

## See also

- [`UIViewPropertyAnimator()`](constructor.md): the duration is given at creation
- [`continueAnimationWithTimingParameters()`](continueanimationwithtimingparameters.md): `durationFactor` is a multiple of it
