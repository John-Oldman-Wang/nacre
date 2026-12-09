---
type: reference
native: UITimingCurveProvider.cubicTimingParameters
---

# `UICubicTimingParameters`: `cubicTimingParameters` property

The **`cubicTimingParameters`** property is the cubic part of this timing curve.

## Value

A [`UICubicTimingParameters`](../ui-cubic-timing-parameters.md) or `null`.

- Read-only.
- On a `UICubicTimingParameters`, it reads as the object itself (measured).

## Examples

```js
const curve = new UICubicTimingParameters({ animationCurve: 'easeIn' });
console.log(curve.cubicTimingParameters !== null);
```

**Result**: Prints `true`.

## Corresponding iOS API

`cubicTimingParameters` of the protocol `UITimingCurveProvider`.

## See also

- [`springTimingParameters`](springtimingparameters.md)
