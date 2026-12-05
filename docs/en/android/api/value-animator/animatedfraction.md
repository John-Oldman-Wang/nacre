---
type: reference
native: "android.animation.ValueAnimator#getAnimatedFraction"
---

# `ValueAnimator`: `animatedFraction` property

The read-only **`animatedFraction`** property is the animation's current progress, already passed through the speed curve ([`interpolator`](interpolator.md)).

## Value

A number, a fraction.

- Readable: yes. Each read is the system's value at that moment.
- Writable: no. Assigning to it throws `TypeError`.
- It is 0 at the start of a pass and 1 at the end.
- At a constant speed it equals the progress in time: for a 300 ms animation played to 150 ms it is 0.5.
- When the speed curve overshoots or first goes backward ([`OvershootInterpolator`](../overshoot-interpolator.md), [`AnticipateInterpolator`](../anticipate-interpolator.md)), it can be less than 0 or greater than 1.
- The value is computed as a 32-bit float, so it may differ slightly from the decimal number.

## Examples

```js
const seek = new ValueAnimator({ values: [0, 100], duration: 300, interpolator: new LinearInterpolator() });
seek.currentPlayTime = 150;
console.log(seek.animatedFraction);
```

**Result**: The console prints `0.5`.

## Corresponding Android API

`ValueAnimator.getAnimatedFraction()`. Java's `setCurrentFraction()` is written in JS as [`currentPlayTime`](currentplaytime.md): `currentPlayTime = duration × fraction`.

## See also

- [`animatedValue`](animatedvalue.md): the value computed from the progress
- [`BaseInterpolator.getInterpolation()`](../base-interpolator/getinterpolation.md): converts progress in time into progress in value
