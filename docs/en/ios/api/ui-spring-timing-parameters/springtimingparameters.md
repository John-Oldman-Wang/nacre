---
type: reference
native: UITimingCurveProvider.springTimingParameters
---

# `UISpringTimingParameters`: `springTimingParameters` property

The **`springTimingParameters`** property is the spring part of this timing curve.

## Value

A [`UISpringTimingParameters`](../ui-spring-timing-parameters.md) or `null`.

- Read-only.
- On a `UISpringTimingParameters`, it reads as the object itself (measured).

## Examples

```js
const spring = new UISpringTimingParameters({ dampingRatio: 0.7 });
console.log(spring.springTimingParameters !== null);
```

**Result**: Prints `true`.

## Corresponding iOS API

`springTimingParameters` of the protocol `UITimingCurveProvider`.

## See also

- [`cubicTimingParameters`](cubictimingparameters.md)
