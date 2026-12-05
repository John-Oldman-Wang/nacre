---
type: reference
native: android.view.animation.LinearInterpolator
status: partial
---

# `LinearInterpolator`

**`LinearInterpolator`** is a constant-speed speed curve: the progress of the value equals the progress of time.

When an animation uses it, the value changes by the same amount in every equal stretch of time. `getInterpolation(t)` returns `t`.

To get constant speed you must write it: when an animation's `interpolator` is `null`, the curve used is accelerate-then-decelerate, not constant speed.

**Inheritance**: [`BaseInterpolator`](base-interpolator.md) → `LinearInterpolator`

## Constructor

[`LinearInterpolator()`](linear-interpolator/constructor.md)

Creates a constant-speed interpolator. It takes no parameters.

## Instance methods

Inherits [`getInterpolation()`](base-interpolator/getinterpolation.md) from [`BaseInterpolator`](base-interpolator.md). It has no readable properties and can't be changed once created.

## Examples

```js
const linear = new LinearInterpolator();
const move = new ValueAnimator({ values: [0, 100], duration: 300, interpolator: linear });
move.currentPlayTime = 75;
console.log(linear.getInterpolation(0.25), move.animatedValue);
```

**Result**: The console prints `0.25 25`.

## Corresponding Android API

`new LinearInterpolator()`. In Java, `setInterpolator(null)` on an animation is also constant speed; in JS, `null` is accelerate-then-decelerate, and for constant speed you write `new LinearInterpolator()`.

## See also

- [`BaseInterpolator`](base-interpolator.md): all the interpolators
- [Making views move](../guides/animation.md#changing-the-speed-curve)
