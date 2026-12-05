---
type: reference
native: "android.graphics.Bitmap#getAllocationByteCount"
---

# `Bitmap`: `allocationByteCount` property

The **`allocationByteCount`** read-only property is how many bytes were allocated for this image's pixel data.

## Value

An integer, in bytes.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Not smaller than [`byteCount`](bytecount.md). The pixel data actually uses `byteCount`, and the memory allocated may be more.
- It doesn't change, and there is no change notification.

## Examples

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
console.log(bitmap.allocationByteCount >= bitmap.byteCount);
```

**Result**: The console prints `true`.

## Corresponding Android API

`Bitmap.getAllocationByteCount()`.

## See also

- [`byteCount`](bytecount.md): how many bytes the pixel data takes
