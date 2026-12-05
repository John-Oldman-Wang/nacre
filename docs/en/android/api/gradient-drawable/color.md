---
type: reference
native: "android.graphics.drawable.GradientDrawable#setColor"
---

# `GradientDrawable`: `color` property

The **`color`** property is the solid color fill of a [`GradientDrawable`](../gradient-drawable.md).

## Value

A [color](../colors.md) string, or `null`.

- Readable: yes. What you read back is the string you wrote, with spaces and case unchanged.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `null`, no solid color fill.
- Writing a color sets the gradient [`colors`](colors.md) to `null`: only one of solid color and gradient can exist.
- Writing `null` removes only the solid color. Writing `color = null` while a gradient is in use leaves the gradient unaffected.
- The fill is only inside the shape; the border is drawn on the edge of the shape, see [`strokeWidth`](strokewidth.md).

### Invalid values

It doesn't throw. The console prints a warning, and the value doesn't change, and neither does `colors`:

```
[Nacre] color: "green" is not a valid color, ignored
```

`undefined` gives `null`.

## Examples

```js
const bg = new GradientDrawable();
bg.colors = ['#ff0000', '#0000ff'];
bg.color = '#00ff00';
console.log(bg.color, bg.colors);
```

**Result**: The console prints `#00ff00 null`. After the solid color is written, the gradient is removed.

## Corresponding Android API

`GradientDrawable.setColor(int)` and `getColor()` (Java returns a `ColorStateList`). The color is written as a CSS string, see [Colors](../colors.md).

## See also

- [`colors`](colors.md): gradient fill
- [Only one of solid color and gradient](../gradient-drawable.md#only-one-of-solid-color-and-gradient)
