---
type: reference
native: "android.view.animation.LinearInterpolator#LinearInterpolator()"
---

# `LinearInterpolator()` constructor

The **`LinearInterpolator()`** constructor creates a [`LinearInterpolator`](../linear-interpolator.md).

## Syntax

```
new LinearInterpolator()
```

### Parameters

None.

### Return value

A new `LinearInterpolator`.

### Exceptions

**`TypeError`**

- One argument is passed and it is not an object, nor `null` or `undefined`: `Failed to construct 'LinearInterpolator': parameter 1 is not of type 'object'.`

## Examples

```js
const linear = new LinearInterpolator();
console.log(linear.getInterpolation(0.3));
```

**Result**: The console prints a number near `0.3` (computed as a 32-bit float).

## Corresponding Android API

`new LinearInterpolator()`.

## See also

- [`LinearInterpolator`](../linear-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
