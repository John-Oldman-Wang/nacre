---
type: reference
native: android.view.animation.OvershootInterpolator
status: partial
---

# `OvershootInterpolator`

**`OvershootInterpolator`** is a speed curve that overshoots the end and comes back: the value first goes past the end, then returns to the end and stops.

The curve is (t − 1)² × ((tension + 1) × (t − 1) + tension) + 1, where `t` is the progress of time. In the stretch before the end the value is greater than 1, and finally it returns to 1. `tension` defaults to 2; the larger it is, the further it overshoots; when it is 0 it doesn't overshoot.

It suits things that pop up: grow a little larger than the target, then shrink back to the target size.

**Inheritance**: [`BaseInterpolator`](base-interpolator.md) → `OvershootInterpolator`

## Constructor

[`OvershootInterpolator()`](overshoot-interpolator/constructor.md)

Creates an interpolator that overshoots and comes back; `tension` is optional.

## Instance methods

Inherits [`getInterpolation()`](base-interpolator/getinterpolation.md) from [`BaseInterpolator`](base-interpolator.md). It has no readable properties and can't be changed once created.

## Examples

```js
const pop = new OvershootInterpolator();
console.log(pop.getInterpolation(0.8) > 1, pop.getInterpolation(1));
```

**Result**: The console prints `true 1`.

## Corresponding Android API

`new OvershootInterpolator()` and `new OvershootInterpolator(float tension)`. In JS, `tension` is written in options.

## See also

- [`BaseInterpolator`](base-interpolator.md): all the interpolators
- [`AnticipateInterpolator`](anticipate-interpolator.md): pulls back first
- [`BounceInterpolator`](bounce-interpolator.md): bounces a few times at the end
- [Making views move](../guides/animation.md#changing-the-speed-curve)
