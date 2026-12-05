---
type: reference
native: "android.graphics.Bitmap#getWidth"
---

# `Bitmap`: `width` property

The **`width`** read-only property is the image's width, in pixels.

## Value

A positive integer, in pixels.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is however many columns the image's pixel data has, regardless of the screen's density. How wide the image is shown on the screen is decided by the view that shows it and [`density`](density.md).
- The image's size doesn't change, and there is no change notification.
- It can still be read after [`recycle()`](recycle.md).

## Examples

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png');
console.log(bitmap.width, bitmap.height);
```

**Result**: When `assets/images/halves.png` is a 40 × 30 image, the console prints `40 30`.

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { targetSampleSize: 2 });
console.log(bitmap.width);
```

**Result**: The console prints `20`. Decoded at 1/2, the width is half the original.

## Corresponding Android API

`Bitmap.getWidth()`.

## See also

- [`height`](height.md): the image's height
- [Units](../units.md#pixels-in-images)
