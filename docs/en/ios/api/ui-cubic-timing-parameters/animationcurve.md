---
type: reference
native: UICubicTimingParameters.animationCurve
---

# `UICubicTimingParameters`: `animationCurve` property

The **`animationCurve`** property is the name of the built-in curve given at creation.

## Value

A string, one of `'easeInOut'`, `'easeIn'`, `'easeOut'`, and `'linear'`; or `null`.

- Read-only. Assigning to it throws `TypeError` (measured).
- When created with `animationCurve`, it reads as that name (measured).
- When created with control points, it reads as `null` (measured). For the shape of the curve, see [`controlPoint1`](controlpoint1.md) and [`controlPoint2`](controlpoint2.md).
- When created without arguments, it also reads as `null` (measured): the system's default curve isn't one of these four.

## Examples

```js
const curve = new UICubicTimingParameters({ animationCurve: 'easeOut' });
console.log(curve.animationCurve);
```

**Result**: Prints `easeOut`.

## Corresponding iOS API

`UICubicTimingParameters.animationCurve`. `UIViewAnimationCurveEaseInOut` is written `'easeInOut'`, `UIViewAnimationCurveEaseIn` is written `'easeIn'`, `UIViewAnimationCurveEaseOut` is written `'easeOut'`, and `UIViewAnimationCurveLinear` is written `'linear'`.

## See also

- [`timingCurveType`](timingcurvetype.md): tells a built-in curve apart from a curve defined by control points
