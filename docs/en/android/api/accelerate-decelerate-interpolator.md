---
type: reference
native: android.view.animation.AccelerateDecelerateInterpolator
status: partial
---

# `AccelerateDecelerateInterpolator`

**`AccelerateDecelerateInterpolator`** is an accelerate-then-decelerate speed curve: slow at both ends, fast in the middle.

The curve is half a cosine: cos((t + 1)π) / 2 + 0.5, where `t` is the progress of time. It is symmetric about the midpoint, and when `t` is 0.5 the value is also 0.5.

When an animation's `interpolator` is `null`, this is the curve used, so most of the time you don't need to create it yourself.

**Inheritance**: [`BaseInterpolator`](base-interpolator.md) → `AccelerateDecelerateInterpolator`

## Constructor

[`AccelerateDecelerateInterpolator()`](accelerate-decelerate-interpolator/constructor.md)

Creates an accelerate-then-decelerate interpolator. It takes no parameters.

## Instance methods

Inherits [`getInterpolation()`](base-interpolator/getinterpolation.md) from [`BaseInterpolator`](base-interpolator.md). It has no readable properties and can't be changed once created.

## Examples

```js
const ease = new AccelerateDecelerateInterpolator();
console.log(ease.getInterpolation(0.5), ease.getInterpolation(0.25));
```

**Result**: The console prints `0.5` and `0.1464…`: in the first quarter of the time it has gone only about 15%.

## Corresponding Android API

`new AccelerateDecelerateInterpolator()`. Java's `ValueAnimator` also defaults to it when no interpolator is set.

## See also

- [`BaseInterpolator`](base-interpolator.md): all the interpolators
- [Making views move](../guides/animation.md#changing-the-speed-curve)
