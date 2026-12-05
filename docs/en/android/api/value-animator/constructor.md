---
type: reference
native: "android.animation.ValueAnimator#ValueAnimator()"
---

# `ValueAnimator()` constructor

The **`ValueAnimator()`** constructor creates a [`ValueAnimator`](../value-animator.md) from an options object.

## Syntax

```
new ValueAnimator({ values })
new ValueAnimator({ values, duration, startDelay, interpolator, repeatCount, repeatMode })
```

### Parameters

Each member of options is also a property with the same name; see the property pages for values, defaults and effects. A member whose value is `undefined` is treated as not written.

**`options.values`**

Required. The values it passes through in order: at least one, all numbers or all [color](../colors.md) strings. See [`values`](values.md).

**`options.duration`**

How long one pass takes, in milliseconds, not less than 0. Defaults to `300` when not written. See [`duration`](duration.md).

**`options.startDelay`**

How long to wait before starting, in milliseconds, not less than 0. Defaults to `0` when not written. See [`startDelay`](startdelay.md).

**`options.interpolator`**

The speed curve, an interpolator or `null`. Defaults to `null` when not written: accelerate first, then decelerate. See [`interpolator`](interpolator.md).

**`options.repeatCount`**

How many times to repeat after the first pass; `Infinity` repeats forever. Defaults to `0` when not written. See [`repeatCount`](repeatcount.md).

**`options.repeatMode`**

`'restart'` or `'reverse'`. Defaults to `'restart'` when not written. See [`repeatMode`](repeatmode.md).

### Return value

A new `ValueAnimator` that has not started playing.

### Exceptions

All members are checked before creation, and one wrong member throws, so you never get an animator that was only half set up. All error messages begin with `Failed to construct 'ValueAnimator': `; only the second half is listed below.

**`TypeError`**

- No argument: `1 argument required, but only 0 present.`
- The argument is not an object: `parameter 1 is not of type 'object'.`
- No `values`: `required member values is undefined.`
- `values` is not an array: `values: expected an array, got 5`.
- `values` mixes numbers and strings: `values: values must be all numbers or all colors`.
- `values` contains a number that is not finite: `values: expected a finite number, got NaN`.
- `values` contains an invalid color: `values: "nope" is not a valid color`.
- `duration` or `startDelay` is not a finite number: for example `duration: expected a finite number, got "long"`.
- `interpolator` is not an interpolator: `interpolator: expected a BaseInterpolator, got Object`.
- `repeatCount` is `NaN` or can't be converted to a number: `repeatCount: expected a number, got "infinite"`.
- `repeatMode` is wrong: `repeatMode has no value "pingpong"; expected one of: restart / reverse`.

**`RangeError`**

- `values` is an empty array: `values: at least 1 value is required, got 0`.
- `duration`, `startDelay` or `repeatCount` is negative: for example `duration: expected a number not less than 0, got -1`.

## Examples

```js
const pulse = new ValueAnimator({
  values: [1, 1.2, 1],
  duration: 600,
  interpolator: new LinearInterpolator(),
  repeatCount: Infinity,
});
console.log(pulse.duration, pulse.repeatCount, pulse.isStarted);
```

**Result**: The console prints `600 Infinity false`.

```js
try {
  new ValueAnimator({ values: [] });
} catch (err) {
  console.log(String(err));
}
```

**Result**: The console prints `RangeError: Failed to construct 'ValueAnimator': values: at least 1 value is required, got 0`.

## Corresponding Android API

`ValueAnimator.ofFloat()`, `ofArgb()` and a series of setters. In JS it is always `new` plus options: numeric animations and color animations are both `new ValueAnimator()`, decided by whether `values` holds numbers or colors.

## See also

- [`ValueAnimator`](../value-animator.md)
- [`ObjectAnimator()`](../object-animator/constructor.md): three more members: `target`, `propertyName`, `autoCancel`
