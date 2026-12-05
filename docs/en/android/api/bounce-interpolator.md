---
type: reference
native: android.view.animation.BounceInterpolator
status: partial
---

# `BounceInterpolator`

**`BounceInterpolator`** represents a speed curve that bounces a few times when it reaches the end: the value hits the end like a ball hitting the ground, bounces up, and falls again, with the amplitude getting smaller each time.

When it bounces up, the value is less than 1 and does not go past the end. The curve is made of several parabola segments with approximate constants, so at 1 it is not exactly 1 but 1.0000545.

It suits things that drop and land in place.

**Inheritance**: [`BaseInterpolator`](base-interpolator.md) → `BounceInterpolator`

## Constructor

[`BounceInterpolator()`](bounce-interpolator/constructor.md)

Creates a bouncing interpolator. It takes no parameters.

## Instance methods

Inherits [`getInterpolation()`](base-interpolator/getinterpolation.md) from [`BaseInterpolator`](base-interpolator.md). There are no readable properties; once created, it can't be changed.

## Examples

```js
const bounce = new BounceInterpolator();
console.log(bounce.getInterpolation(1));
```

**Result**: The console prints a number close to `1.0000545` (computed as a 32-bit float).

## Corresponding Android API

`new BounceInterpolator()`.

## See also

- [`BaseInterpolator`](base-interpolator.md): all interpolators
- [`OvershootInterpolator`](overshoot-interpolator.md): overshoots the end once and comes back
- [Making views move](../guides/animation.md#changing-the-speed-curve)
