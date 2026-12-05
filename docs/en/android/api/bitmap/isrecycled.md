---
type: reference
native: "android.graphics.Bitmap#isRecycled"
---

# `Bitmap`: `isRecycled` property

The **`isRecycled`** read-only property is whether this image's pixel memory has been released with [`recycle()`](recycle.md).

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- A newly obtained image is `false`. After a successful [`recycle()`](recycle.md) it is `true`, and from then on it stays `true`.
- When it is `true`, reading pixels, scaling, cropping, and creating a [`BitmapDrawable`](../bitmap-drawable.md) all throw a `DOMException` of `InvalidStateError`. `width` and `height` can still be read.
- It changes only when JS calls `recycle()`, so there is no change notification.

## Examples

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png');
console.log(bitmap.isRecycled);
bitmap.recycle();
console.log(bitmap.isRecycled, bitmap.width);
```

**Result**: The console first prints `false`, then `true 40`.

## Corresponding Android API

`Bitmap.isRecycled()`.

## See also

- [`recycle()`](recycle.md): releases the pixel memory
