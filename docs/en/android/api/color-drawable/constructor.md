---
type: reference
native: "android.graphics.drawable.ColorDrawable#ColorDrawable(int)"
---

# `ColorDrawable()` constructor

The **`ColorDrawable()`** constructor creates a [`ColorDrawable`](../color-drawable.md): a block of solid color.

## Syntax

```
new ColorDrawable()
new ColorDrawable(color)
```

### Parameters

**`color`**

Optional. A [color](../colors.md) string, such as `'#336699'` or `'rgba(0, 0, 0, 0.5)'`. If omitted, it is the fully transparent `'#00000000'`.

### Return value

A new `ColorDrawable`. Its [`color`](color.md) reads back the string you gave, and its [`alpha`](../drawable/alpha.md) is `1`.

### Exceptions

**`TypeError`**

`color` is not a valid color, such as `'#GGG'`, `'red'` or `null`: `Failed to construct 'ColorDrawable': "#GGG" is not a valid color`.

## Examples

```js
const blue = new ColorDrawable('rgb(0, 0, 255)');
const clear = new ColorDrawable();
console.log(blue.color, clear.color);
```

**Result**: The console prints `rgb(0, 0, 255) #00000000`.

```js
try {
  new ColorDrawable('#GGG');
} catch (err) {
  console.log(String(err));
}
```

**Result**: The console prints `TypeError: Failed to construct 'ColorDrawable': "#GGG" is not a valid color`.

## Corresponding Android API

`new ColorDrawable(int)` and `new ColorDrawable()`. The color is written as a CSS string, and an 8-digit hexadecimal color has the opacity last; see [Colors](../colors.md).

## See also

- [`color`](color.md): change the color after creating it
