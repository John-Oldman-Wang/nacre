---
type: reference
native: CGVectorMake
---

# `CGVector()` constructor

The **`CGVector()`** constructor creates a vector.

## Syntax

```
new CGVector([dx[, dy]])
```

### Parameters

**`dx`**

The horizontal component; positive to the right.

**`dy`**

The vertical component; positive downward.

The unit is set by where it is used. Each argument is converted to a number:

- When omitted (`undefined`), the field is 0.
- Values that can be converted to a number (`'3'`, `null`, `true`) use the result of `Number()`: `3`, `0`, `1`. Type checking reports an error, so this isn't recommended.

### Return value

A new `CGVector`. Its fields are read-only; see [Structs](../structs.md#fields-are-read-only-replace-the-whole-struct-to-change-one).

### Exceptions

**`TypeError`**

An argument can't be converted to a finite number (`NaN`, `Infinity`, `'abc'`): `a struct field must be a finite number, got NaN`, ending with the value received.

## Examples

```js
const v = new CGVector(3, 4);
console.log(String(v));
```

**Result**: Prints `CGVector(3, 4)`.

## Corresponding iOS API

`CGVectorMake`.

## See also

- [Structs](../structs.md): the rules shared by all structs: fields are read-only, plain objects are accepted on write, and reads return new objects
