---
type: reference
native: UITimingCurveProvider.cubicTimingParameters
---

# `UISpringTimingParameters`: `cubicTimingParameters` property

The **`cubicTimingParameters`** property is the cubic part of this timing curve.

## Value

A [`UICubicTimingParameters`](../ui-cubic-timing-parameters.md) or `null`.

- Read-only.
- On a `UISpringTimingParameters`, it reads as `null` (measured).

## Examples

```js
const spring = new UISpringTimingParameters({ dampingRatio: 0.7 });
console.log(spring.cubicTimingParameters);
```

**Result**: Prints `null`.

## Corresponding iOS API

`cubicTimingParameters` of the protocol `UITimingCurveProvider`.

## See also

- [`springTimingParameters`](springtimingparameters.md)
