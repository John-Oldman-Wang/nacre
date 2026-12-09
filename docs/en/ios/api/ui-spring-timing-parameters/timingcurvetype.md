---
type: reference
native: UITimingCurveProvider.timingCurveType
---

# `UISpringTimingParameters`: `timingCurveType` property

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
- On a `UISpringTimingParameters`, it reads as `'spring'` (measured).

## Examples

```js
const spring = new UISpringTimingParameters({ dampingRatio: 0.7 });
console.log(spring.timingCurveType);
```

**Result**: Prints `spring`.

## Corresponding iOS API

`timingCurveType` of the protocol `UITimingCurveProvider`.

## See also

- `timingCurveType` of [`UICubicTimingParameters`](../ui-cubic-timing-parameters/timingcurvetype.md)
