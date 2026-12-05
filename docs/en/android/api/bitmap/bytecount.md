---
type: reference
native: "android.graphics.Bitmap#getByteCount"
---

# `Bitmap`: `byteCount` property

The **`byteCount`** read-only property is how many bytes the image's pixel data takes.

## Value

An integer, in bytes.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Equal to width × height × bytes per pixel. How many bytes each pixel takes is decided by [`config`](config.md); `'argb8888'` is 4 bytes: a 40 × 30 image is 4800 bytes.
- The memory actually allocated for this image may be more; read [`allocationByteCount`](allocationbytecount.md).
- It doesn't change, and there is no change notification.

## Examples

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
console.log(bitmap.byteCount);
```

**Result**: When `assets/images/halves.png` is a 40 × 30 image, the console prints `4800`.

## Corresponding Android API

`Bitmap.getByteCount()`.

## See also

- [`allocationByteCount`](allocationbytecount.md): how many bytes were actually allocated
- [`config`](config.md): the pixel format
