---
type: reference
native: CGVector
status: partial
---

# `CGVector`

**`CGVector`** represents a vector in the plane: a horizontal component `dx` and a vertical component `dy`. The unit is set by where it is used.

The initial velocity [`initialVelocity`](ui-spring-timing-parameters/initialvelocity.md) of [`UISpringTimingParameters`](ui-spring-timing-parameters.md) is a `CGVector`, in "multiples of the full distance per second".

Its fields are read-only; to change one, replace the whole struct with a new one. Where a struct is accepted on write, you can also give a plain object with all the fields. Each read of a property returns a new object. These rules hold for all structs; see [Structs](structs.md).

**Inheritance**: None. `CGVector` is a plain JS class; it doesn't inherit from `NSObject` and isn't an `EventTarget`.

## Constructor

[`CGVector()`](cg-vector/constructor.md)

Creates a vector from two components. Omitted arguments are 0.

## Instance properties

| Property | Description |
| --- | --- |
| [`dx`](cg-vector/dx.md) <small>read-only</small> | The horizontal component |
| [`dy`](cg-vector/dy.md) <small>read-only</small> | The vertical component |

## Examples

```js
const spring = new UISpringTimingParameters({
  dampingRatio: 0.8,
  initialVelocity: new CGVector(0, 2),
});
console.log(String(spring.initialVelocity));
```

**Effect**: The console prints `CGVector(0, 2)`.

## Corresponding iOS API

| ObjC | JS |
| --- | --- |
| `CGVectorMake(0, 2)` | `new CGVector(0, 2)` |

## See also

- [Structs](structs.md): the rules shared by all structs, and converting to strings and JSON
- [`UISpringTimingParameters`](ui-spring-timing-parameters.md): uses it for the spring's initial velocity
