---
type: reference
native: "android.graphics.Bitmap#getHeight"
---

# `Bitmap`: `height` property

The **`height`** read-only property is the image's height, in pixels.

## Value

A positive integer, in pixels.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is however many rows the image's pixel data has, regardless of the screen's density. How tall the image is shown on the screen is decided by the view that shows it and [`density`](density.md).
- The image's size doesn't change, and there is no change notification.
- It can still be read after [`recycle()`](recycle.md).

## Examples

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png');
const ratio = bitmap.width / bitmap.height;
console.log(ratio.toFixed(2));
```

**Result**: When `assets/images/halves.png` is a 40 × 30 image, the console prints `1.33`: the image's aspect ratio.

## Corresponding Android API

`Bitmap.getHeight()`.

## See also

- [`width`](width.md): the image's width
- [Units](../units.md#pixels-in-images)
