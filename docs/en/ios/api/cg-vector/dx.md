---
type: reference
native: CGVector.dx
---

# `CGVector`: `dx` property

The **`dx`** property is the vector's horizontal component.

## Value

A number, positive to the right. The unit is set by where it is used: in [`initialVelocity`](../ui-spring-timing-parameters/initialvelocity.md), it is "multiples of the full distance per second".

- Read-only. Assigning to it throws `TypeError: dx is read-only: structs are values, assign a whole new one instead`.
- The value is fixed at construction and doesn't change afterward.

## Examples

```js
const v = new CGVector(3, 4);
console.log(v.dx);
```

**Result**: Prints `3`.

## Corresponding iOS API

The C struct field `CGVector.dx`.

## See also

- [`CGVector()`](constructor.md): this field is given at construction
- [Structs](../structs.md): the rules shared by all structs: fields are read-only, plain objects are accepted on write, and reads return new objects
