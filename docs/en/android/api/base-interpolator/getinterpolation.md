---
type: reference
native: "android.view.animation.BaseInterpolator#getInterpolation"
---

# `BaseInterpolator`: `getInterpolation()` method

The **`getInterpolation()`** method takes the progress of time and computes the progress of the value along the interpolator's curve.

## Syntax

```
getInterpolation(input)
```

### Parameters

**`input`**

The progress of time: 0 is the start of the animation and 1 is the end of one pass. Converted with `Number()`: `'0.5'` gives 0.5.

### Return value

A number, the progress of the value. Most curves are 0 at 0 and 1 at 1. Curves that pull back first or overshoot can be less than 0 or greater than 1 partway through.

The result is computed as a 32-bit float, so it may differ slightly from the decimal number.

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'getInterpolation': 1 argument required, but only 0 present.`
- `input` is not a finite number: `getInterpolation: expected a finite number, got "x"`.

## Description

When an animation uses an interpolator, it calls the curve once per frame with the progress of time and uses the result to pick a value among `values`: a result of 0 picks the first value, 1 picks the last value, and 1.1 overshoots the last value by 10%.

Overriding this method in a subclass doesn't change the animation's curve; see [Subclassing interpolators](../base-interpolator.md#subclassing-interpolators).

## Examples

```js
const overshoot = new OvershootInterpolator();
console.log(overshoot.getInterpolation(0.8) > 1, overshoot.getInterpolation(1));
```

**Result**: The console prints `true 1`. At 80% of the time it has already overshot the end, and it comes back to the end at last.

## Corresponding Android API

`TimeInterpolator.getInterpolation(float)`.

## See also

- [`BaseInterpolator`](../base-interpolator.md): all the curves
- [`animatedFraction`](../value-animator/animatedfraction.md): the animation's current progress through the curve
