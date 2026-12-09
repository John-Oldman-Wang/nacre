---
type: reference
native: UITimingCurveProvider.springTimingParameters
---

# `UICubicTimingParameters`: `springTimingParameters` property

The **`springTimingParameters`** property is the spring part of this timing curve.

## Value

A [`UISpringTimingParameters`](../ui-spring-timing-parameters.md) or `null`.

- Read-only.
- On a `UICubicTimingParameters`, it reads as `null` (measured).

## Examples

```js
const curve = new UICubicTimingParameters({ animationCurve: 'easeIn' });
console.log(curve.springTimingParameters);
```

**Result**: Prints `null`.

## Corresponding iOS API

`springTimingParameters` of the protocol `UITimingCurveProvider`.

## See also

- [`cubicTimingParameters`](cubictimingparameters.md)
