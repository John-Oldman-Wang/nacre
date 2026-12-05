---
type: reference
native: "android.graphics.drawable.GradientDrawable#setUseLevel"
---

# `GradientDrawable`: `useLevel` property

The **`useLevel`** property says whether the gradient scales with the `Drawable`'s level. It has no effect when there is no gradient.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `false`: the gradient is drawn to fill, as usual.
- How the gradient looks on the screen with `true` is **not verified on a device**.

### Invalid values

It doesn't report an error. The value is converted as truthy or falsy.

## Examples

```js
const bg = new GradientDrawable();
bg.colors = ['#000000', '#ffffff'];
console.log(bg.useLevel);
```

**Result**: The console prints `false`.

## Corresponding Android API

`GradientDrawable.setUseLevel(boolean)` and `getUseLevel()`.

## See also

- [`colors`](colors.md): the colors of the gradient
