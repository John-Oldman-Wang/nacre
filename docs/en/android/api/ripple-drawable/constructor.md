---
type: reference
native: "android.graphics.drawable.RippleDrawable#RippleDrawable(ColorStateList,Drawable,Drawable)"
---

# `RippleDrawable()` constructor

The **`RippleDrawable()`** constructor creates a [`RippleDrawable`](../ripple-drawable.md) from one color: the ripple shown on press, with no base and no mask.

## Syntax

```
new RippleDrawable(color)
```

### Parameters

**`color`**

The ripple's [color](../colors.md) string, required. A semi-transparent color is usually used, such as `'#00000020'`, so the content under the ripple is still visible.

Extra arguments are ignored: `new RippleDrawable('#000', content)` doesn't set `content`; write the base separately with [`content`](content.md).

### Return value

A new `RippleDrawable`. [`color`](color.md) reads back the string you gave, and [`radius`](radius.md), [`content`](content.md) and [`mask`](mask.md) are all `null`.

### Exceptions

**`TypeError`**

- No arguments at all: `Failed to construct 'RippleDrawable': 1 argument required, but only 0 present.`
- `color` is not a valid color: `Failed to construct 'RippleDrawable': "nope" is not a valid color`.

## Examples

```js
const ripple = new RippleDrawable('#00000040');
console.log(ripple.color, ripple.content, ripple.radius);
```

**Result**: The console prints `#00000040 null null`.

## Corresponding Android API

`new RippleDrawable(ColorStateList color, Drawable content, Drawable mask)`. Here it takes only the color, and `content` and `mask` are written with properties after creating it; the color is written as a CSS string, with no `ColorStateList`.

## See also

- [`content`](content.md), [`mask`](mask.md)
