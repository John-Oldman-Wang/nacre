---
type: reference
native: "android.view.animation.AccelerateDecelerateInterpolator#AccelerateDecelerateInterpolator()"
---

# `AccelerateDecelerateInterpolator()` constructor

The **`AccelerateDecelerateInterpolator()`** constructor creates an [`AccelerateDecelerateInterpolator`](../accelerate-decelerate-interpolator.md).

## Syntax

```
new AccelerateDecelerateInterpolator()
```

### Parameters

None.

### Return value

A new `AccelerateDecelerateInterpolator`.

### Exceptions

**`TypeError`**

- One argument is passed and it is not an object, nor `null` or `undefined`: `Failed to construct 'AccelerateDecelerateInterpolator': parameter 1 is not of type 'object'.`

## Examples

```js
const fade = new ValueAnimator({ values: [0, 1], interpolator: new AccelerateDecelerateInterpolator() });
console.log(fade.interpolator !== null);
```

**Result**: The console prints `true`. The effect is the same as writing `null` for `interpolator`.

## Corresponding Android API

`new AccelerateDecelerateInterpolator()`.

## See also

- [`AccelerateDecelerateInterpolator`](../accelerate-decelerate-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
