---
type: reference
native: android.view.animation.DecelerateInterpolator
status: partial
---

# `DecelerateInterpolator`

**`DecelerateInterpolator`** is a slower-and-slower speed curve: fastest at the start, slowing down at the end.

The curve is 1 − (1 − t)<sup>2 × factor</sup>, where `t` is the progress of time. `factor` defaults to 1; the larger `factor` is, the faster the start and the gentler the stop at the end.

It suits things that enter the screen: appear quickly and settle slowly into position.

**Inheritance**: [`BaseInterpolator`](base-interpolator.md) → `DecelerateInterpolator`

## Constructor

[`DecelerateInterpolator()`](decelerate-interpolator/constructor.md)

Creates a slower-and-slower interpolator; `factor` is optional.

## Instance methods

Inherits [`getInterpolation()`](base-interpolator/getinterpolation.md) from [`BaseInterpolator`](base-interpolator.md). It has no readable properties and can't be changed once created.

## Examples

```js
console.log(new DecelerateInterpolator().getInterpolation(0.5));
console.log(new DecelerateInterpolator({ factor: 2 }).getInterpolation(0.5));
```

**Result**: The console prints `0.75` first, then `0.9375`. Half the time has passed and the value has gone three quarters of the way (fifteen sixteenths when `factor` is 2).

## Corresponding Android API

`new DecelerateInterpolator()` and `new DecelerateInterpolator(float factor)`. In JS, `factor` is written in options.

## See also

- [`BaseInterpolator`](base-interpolator.md): all the interpolators
- [`AccelerateInterpolator`](accelerate-interpolator.md): the opposite, faster and faster
- [Making views move](../guides/animation.md#changing-the-speed-curve)
