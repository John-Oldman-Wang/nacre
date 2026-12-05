---
type: reference
native: android.view.animation.AccelerateInterpolator
status: partial
---

# `AccelerateInterpolator`

**`AccelerateInterpolator`** is a faster-and-faster speed curve: slow at the start, fastest at the end.

The curve is t<sup>2 × factor</sup>, where `t` is the progress of time. `factor` defaults to 1, and the curve is t²; the larger `factor` is, the slower the start and the steeper the end.

It suits things that leave the screen: start slowly, speed up as they leave, and don't slow down at the end.

**Inheritance**: [`BaseInterpolator`](base-interpolator.md) → `AccelerateInterpolator`

## Constructor

[`AccelerateInterpolator()`](accelerate-interpolator/constructor.md)

Creates a faster-and-faster interpolator; `factor` is optional.

## Instance methods

Inherits [`getInterpolation()`](base-interpolator/getinterpolation.md) from [`BaseInterpolator`](base-interpolator.md). It has no readable properties and can't be changed once created.

## Examples

```js
console.log(new AccelerateInterpolator().getInterpolation(0.5));
console.log(new AccelerateInterpolator({ factor: 2 }).getInterpolation(0.5));
```

**Result**: The console prints `0.25` (0.5²) first, then `0.0625` (0.5⁴).

## Corresponding Android API

`new AccelerateInterpolator()` and `new AccelerateInterpolator(float factor)`. In JS, `factor` is written in options: `new AccelerateInterpolator({ factor: 2 })`.

## See also

- [`BaseInterpolator`](base-interpolator.md): all the interpolators
- [`DecelerateInterpolator`](decelerate-interpolator.md): the opposite, slower and slower
- [Making views move](../guides/animation.md#changing-the-speed-curve)
