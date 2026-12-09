---
type: reference
native: CGVector.dy
---

# `CGVector`: `dy` property

The **`dy`** property is the vector's vertical component.

## Value

A number, positive downward. The unit is set by where it is used: in [`initialVelocity`](../ui-spring-timing-parameters/initialvelocity.md), it is "multiples of the full distance per second".

- Read-only. Assigning to it throws `TypeError: dy is read-only: structs are values, assign a whole new one instead`.
- The value is fixed at construction and doesn't change afterward.

## Examples

```js
const v = new CGVector(3, 4);
console.log(v.dy);
```

**Result**: Prints `4`.

## Corresponding iOS API

The C struct field `CGVector.dy`.

## See also

- [`CGVector()`](constructor.md): this field is given at construction
- [Structs](../structs.md): the rules shared by all structs: fields are read-only, plain objects are accepted on write, and reads return new objects
