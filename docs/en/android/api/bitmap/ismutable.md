---
type: reference
native: "android.graphics.Bitmap#isMutable"
---

# `Bitmap`: `isMutable` property

The **`isMutable`** read-only property is whether this image's pixels can be changed.

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- An image decoded by [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) with `mutableRequired: true` is `true`.
- An image in graphics memory ([`config`](config.md) is `'hardware'`) is `false`.
- It doesn't change, and there is no change notification.

When an image that can't be changed is handed to [`Bitmap.createScaledBitmap()`](createscaledbitmap.md) and scaled to its own size, what you get is this image itself, not a new one.

## Examples

```js
const editable = await AImageDecoder.decodeBitmap('images/halves.png', { mutableRequired: true });
const gpu = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'hardware' });
console.log(editable.isMutable, gpu.isMutable);
```

**Result**: The console prints `true false`.

## Corresponding Android API

`Bitmap.isMutable()`.

## See also

- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md): `mutableRequired`
- [`Bitmap.createScaledBitmap()`](createscaledbitmap.md)
