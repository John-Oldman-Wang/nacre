---
type: reference
native: "android.graphics.Bitmap#eraseColor"
---

# `Bitmap`: `eraseColor()` method

The **`eraseColor()`** method changes every pixel of the whole image to the same color.

## Syntax

```
eraseColor(color)
```

### Parameters

**`color`**

A color string, such as `'#ffffff'` or `'rgba(0, 0, 0, 0.5)'`; see [Colors](../colors.md) for how it is written. `'transparent'` clears the image to full transparency. The color is stored as written, not multiplied by alpha.

### Return value

None (`undefined`). The method is synchronous: when it returns, the whole image has been changed.

### Exceptions

Every error message starts with `Failed to execute 'eraseColor' on 'Bitmap': `; only the second half is written below.

**`TypeError`**

- No argument passed: `1 argument required, but only 0 present.`
- The color is invalid: `"reddish" is not a valid color`.

**`DOMException` (`NoModificationAllowedError`)**

The image can't be changed ([`isMutable`](ismutable.md) is `false`): `the bitmap is immutable; copy({ isMutable: true }) it first`.

**`DOMException` (`InvalidStateError`)**

- The image has already been [`recycle()`](recycle.md)d: `the bitmap has been recycled`.
- The image is in graphics memory ([`config`](config.md) is `'hardware'`): `the pixels of a bitmap with config 'hardware' cannot be changed`.

## Description

- It is often used on a freshly created blank image to lay down a background color first, before changing it with [`setPixel()`](setpixel.md) and [`setPixels()`](setpixels.md).
- To change an image that can't be changed (one that was decoded, for example), first [`copy()`](copy.md) it into one that can: `copy({ isMutable: true })`.
- When the image is being shown in a view on an activity (an `ImageView`'s image, a view's background or foreground, including inside another drawable), the views showing it redraw by themselves after the change: the next frame on screen has the new pixels, with no need to tell the views.

## Examples

```js
const bitmap = Bitmap.createBitmap({ width: 4, height: 3 });
bitmap.eraseColor('#ff0000');
console.log(bitmap.getPixel(0, 0), bitmap.getPixel(3, 2));
bitmap.eraseColor('transparent');
console.log(bitmap.getPixel(0, 0));
```

**Result**: The console first prints `#ff0000 #ff0000`: the top-left and bottom-right corners are both red. Then it prints `#00000000`: the image was cleared to full transparency.

## Corresponding Android API

`Bitmap.eraseColor(int c)`. Java's color is an ARGB integer; here it is a color string. For an image that can't be changed Java throws `IllegalStateException`; here it is `NoModificationAllowedError`. Java doesn't tell the views showing the image that its pixels changed, and you call `invalidate()` yourself; here you don't.

## See also

- [Colors](../colors.md): how a color string is written
- [`setPixel()`](setpixel.md): changes one pixel
- [`Bitmap.createBitmap()`](createbitmap.md): creates a blank image
