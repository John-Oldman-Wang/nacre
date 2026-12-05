---
type: reference
native: "android.graphics.Bitmap#getPixel"
---

# `Bitmap`: `getPixel()` method

The **`getPixel()`** method reads the color of one pixel of the image.

## Syntax

```
getPixel(x, y)
```

### Parameters

**`x`**

An integer, the column the pixel is in, in pixels. 0 is the leftmost column, and the maximum is [`width`](width.md) − 1. A fraction has its fractional part dropped, and a number in a string is converted as usual.

**`y`**

An integer, the row the pixel is in, in pixels. 0 is the top row, and the maximum is [`height`](height.md) − 1.

### Return value

A color string: `'#rrggbb'` for an opaque pixel and `'#rrggbbaa'` for one with alpha, in lowercase letters. See [Colors](../colors.md) for how it is written.

### Exceptions

**`TypeError`**

- Too few arguments: `Failed to execute 'getPixel' on 'Bitmap': 2 arguments required, but only 1 present.`
- A coordinate is not a finite number: `Failed to execute 'getPixel' on 'Bitmap': expected a finite number, got "a"`.

**`RangeError`**

A coordinate is outside the image, including negative numbers: `Failed to execute 'getPixel' on 'Bitmap': (40, 0) is outside the bitmap (40 × 30)`.

**`DOMException` (`InvalidStateError`)**

- The image has already been [`recycle()`](recycle.md)d: `Failed to execute 'getPixel' on 'Bitmap': the bitmap has been recycled`.
- The image is in graphics memory ([`config`](config.md) is `'hardware'`): `Failed to execute 'getPixel' on 'Bitmap': the pixels of a bitmap with config 'hardware' are not readable`.

## Description

When [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) is called without `allocator`, which kind of memory the image is in is decided by the system, and it may be in graphics memory. To read pixels, write `allocator: 'software'` when decoding.

## Examples

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
console.log(bitmap.getPixel(5, 5), bitmap.getPixel(35, 25));
```

**Result**: When `assets/images/halves.png` is a 40 × 30 image, red on the left half and blue on the right half, the console prints `#ff0000 #0000ff`.

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
try {
  bitmap.getPixel(bitmap.width, 0);
} catch (err) {
  console.log(err.name);
}
```

**Result**: The console prints `RangeError`. The rightmost column is `width - 1`.

## Corresponding Android API

`Bitmap.getPixel(int x, int y)`. Java returns an ARGB integer; here a color string is returned. For an image in graphics memory or a released image, Java throws `IllegalStateException`, and for out-of-bounds coordinates it throws `IllegalArgumentException`; here these are `InvalidStateError` and `RangeError` respectively.

## See also

- [Colors](../colors.md): how a color string is written
- [`config`](config.md): the pixel format
