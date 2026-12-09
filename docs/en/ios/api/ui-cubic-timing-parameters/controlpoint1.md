---
type: reference
native: UICubicTimingParameters.controlPoint1
---

# `UICubicTimingParameters`: `controlPoint1` property

The **`controlPoint1`** property is the first control point of a cubic Bézier timing curve.

## Value

A [`CGPoint`](../cg-point.md). The x-coordinate is the fraction of time, and the y-coordinate is the fraction of progress; the curve goes from (0, 0) to (1, 1).

- Read-only.
- When created with control points, it reads as the point given at creation (measured).
- When created with a built-in curve name, it reads as that curve's control point: the two control points of `'easeIn'` are about (0.42, 0) and (1, 1) (measured). When created without arguments, the two control points are about (0.25, 0.1) and (0.25, 1) (measured).
- The system stores single-precision numbers, so values may read back with some error: 0.1 reads as `0.10000000149011612` (measured).
- Each read returns a new `CGPoint`.

## Examples

```js
const curve = new UICubicTimingParameters({
  controlPoint1: { x: 0.25, y: 0.5 },
  controlPoint2: { x: 0.75, y: 1 },
});
console.log(String(curve.controlPoint1));
```

**Result**: Prints `CGPoint(0.25, 0.5)`.

## Corresponding iOS API

`UICubicTimingParameters.controlPoint1`.

## See also

- [`controlPoint2`](controlpoint2.md)
