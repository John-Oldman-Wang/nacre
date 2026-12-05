---
type: reference
native: "android.graphics.drawable.ColorDrawable#setColor"
---

# `ColorDrawable`: `color` property

The **`color`** property is the color a [`ColorDrawable`](../color-drawable.md) fills with.

## Value

A [color](../colors.md) string.

- Readable: yes. What you read back is the string you wrote, with spaces and case unchanged: writing `'RGB(1, 2, 3)'` reads back `'RGB(1, 2, 3)'`.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: the color given at construction; `'#00000000'` (fully transparent) if none was given.
- The color you read back isn't multiplied by [`alpha`](../drawable/alpha.md): after changing `alpha`, `color` is still what you wrote.

### Invalid values

It doesn't throw. The console prints a warning and the value doesn't change:

```
[Nacre] color: "#GGG" is not a valid color, ignored
```

`'red'`, `'#12345'`, `'hsl(0 100% 50%)'`, `'rgb(1, 2)'`, an empty string, `null` and numbers are also invalid and are handled the same way.

## Examples

```js
const fill = new ColorDrawable();
fill.color = '#ff000080';
console.log(fill.color);
fill.color = '#GGG';
console.log(fill.color);
```

**Result**

- The console first prints `#ff000080`: a semi-transparent red, with the opacity in the last two digits.
- Then it prints the warning `[Nacre] color: "#GGG" is not a valid color, ignored`.
- Finally it prints `#ff000080`; the color didn't change.

## Corresponding Android API

`ColorDrawable.setColor(int)` and `getColor()`. Java's `getColor()` multiplies in the opacity from `setAlpha()`; here, the string you wrote is read back.

## See also

- [Colors](../colors.md): which colors you can write
- [`Drawable`: `alpha`](../drawable/alpha.md)
