---
type: reference
native: UITimingCurveProvider.timingCurveType
---

# `UICubicTimingParameters`: `timingCurveType` property

The **`timingCurveType`** property says which kind of timing curve this is.

## Value

A string, one of the four below:

| Value | Meaning |
| --- | --- |
| `'builtin'` | A built-in curve (`animationCurve`) |
| `'cubic'` | A cubic Bézier curve defined by two control points |
| `'spring'` | A spring |
| `'composed'` | A cubic curve and a spring combined |

- Read-only.
- When created with control points, it is `'cubic'` (measured). When created with a built-in curve name, it is `'builtin'`, and when created without arguments, it is also `'builtin'` (measured).

## Examples

```js
const curve = new UICubicTimingParameters({
  controlPoint1: { x: 0.25, y: 0.5 },
  controlPoint2: { x: 0.75, y: 1 },
});
console.log(curve.timingCurveType);
```

**Result**: Prints `cubic`.

## Corresponding iOS API

`timingCurveType` of the protocol `UITimingCurveProvider`.

## See also

- `timingCurveType` of [`UISpringTimingParameters`](../ui-spring-timing-parameters/timingcurvetype.md)
