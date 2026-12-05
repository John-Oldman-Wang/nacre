---
type: reference
native: android.view.animation.AnticipateInterpolator
status: partial
---

# `AnticipateInterpolator`

**`AnticipateInterpolator`** is a speed curve that pulls back a little and then moves forward: the value first goes a short way in the opposite direction, then speeds up to the end.

The curve is t² × ((tension + 1) × t − tension), where `t` is the progress of time. The value is less than 0 for the first part. `tension` defaults to 2; the larger it is, the further it pulls back; when it is 0 it doesn't pull back, and the curve is t³.

It gives a motion a wind-up: for example, a card squeezes to the left before sliding away to the right.

**Inheritance**: [`BaseInterpolator`](base-interpolator.md) → `AnticipateInterpolator`

## Constructor

[`AnticipateInterpolator()`](anticipate-interpolator/constructor.md)

Creates an interpolator that pulls back first; `tension` is optional.

## Instance methods

Inherits [`getInterpolation()`](base-interpolator/getinterpolation.md) from [`BaseInterpolator`](base-interpolator.md). It has no readable properties and can't be changed once created.

## Examples

```js
console.log(new AnticipateInterpolator().getInterpolation(0.5));
console.log(new AnticipateInterpolator({ tension: 3 }).getInterpolation(0.5));
```

**Result**: The console prints `-0.125` first, then `-0.25`. When half the time has passed, the value is still on the opposite side of the start.

## Corresponding Android API

`new AnticipateInterpolator()` and `new AnticipateInterpolator(float tension)`. In JS, `tension` is written in options.

## See also

- [`BaseInterpolator`](base-interpolator.md): all the interpolators
- [`OvershootInterpolator`](overshoot-interpolator.md): overshoots the end and comes back
- [`AnticipateOvershootInterpolator`](anticipate-overshoot-interpolator.md): both ends
- [Making views move](../guides/animation.md#changing-the-speed-curve)
