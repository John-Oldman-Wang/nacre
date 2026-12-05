---
type: reference
native: android.view.animation.PathInterpolator
status: partial
---

# `PathInterpolator`

**`PathInterpolator`** represents a speed curve given by a cubic Bézier curve, the same as CSS `cubic-bezier()`.

The curve goes from (0, 0) to (1, 1), and its shape is determined by two control points (`x1`, `y1`) and (`x2`, `y2`). The horizontal axis is the progress of time and the vertical axis is the progress of the value. A `cubic-bezier(x1, y1, x2, y2)` from CSS or a design tool can be copied as `new PathInterpolator({ x1, y1, x2, y2 })`.

`x1` and `x2` must be between 0 and 1; `y1` and `y2` are not limited: when `y` is outside 0 to 1, the curve overshoots the end or pulls back first.

Use it when the built-in curves are not enough: if a design gives you a curve, write it as given.

**Inheritance**: [`BaseInterpolator`](base-interpolator.md) → `PathInterpolator`

## Constructor

[`PathInterpolator()`](path-interpolator/constructor.md)

Creates a curve from two control points. All four members are required.

## Instance methods

Inherits [`getInterpolation()`](base-interpolator/getinterpolation.md) from [`BaseInterpolator`](base-interpolator.md). There are no readable properties; once created, it can't be changed.

## Examples

```js
const standard = new PathInterpolator({ x1: 0.4, y1: 0, x2: 0.2, y2: 1 });
console.log(standard.getInterpolation(0), standard.getInterpolation(1));
console.log(standard.getInterpolation(0.5) > 0.5);
```

**Result**: The console prints `0 1`, then `true`: this curve starts slowly and is fast later, so when half of the time has passed, the value has gone more than half.

## Corresponding Android API

`new PathInterpolator(float controlX1, float controlY1, float controlX2, float controlY2)`. In JS the four numbers go in options.

## See also

- [`BaseInterpolator`](base-interpolator.md): all interpolators
- [Making views move](../guides/animation.md#changing-the-speed-curve)
