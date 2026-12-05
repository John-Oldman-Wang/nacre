---
type: reference
native: "android.view.animation.CycleInterpolator#CycleInterpolator(float)"
---

# `CycleInterpolator()` constructor

The **`CycleInterpolator()`** constructor creates a [`CycleInterpolator`](../cycle-interpolator.md).

## Syntax

```
new CycleInterpolator(cycles)
```

### Parameters

**`cycles`**

Required. How many round trips it makes. Converted with `Number()`. It can be fractional.

### Return value

A new `CycleInterpolator`.

### Exceptions

**`TypeError`**

- No argument is passed: `Failed to construct 'CycleInterpolator': 1 argument required, but only 0 present.`
- `cycles` is not a finite number: `Failed to construct 'CycleInterpolator': expected a finite number, got "x"`.

## Examples

```js
const once = new CycleInterpolator(1);
console.log(once.getInterpolation(0.25));
```

**Result**: The console prints `1`: with one round trip, the highest point is reached at a quarter of the time.

## Corresponding Android API

`new CycleInterpolator(float cycles)`. It has only one required parameter, so it is passed directly as in Java, without options.

## See also

- [`CycleInterpolator`](../cycle-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
