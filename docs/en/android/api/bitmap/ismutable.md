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
- An image decoded by [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) with `mutableRequired: true` is `true`, and without it `false`.
- A blank image created by [`Bitmap.createBitmap({ width, height })`](createbitmap.md) is `true`.
- An image from [`copy()`](copy.md) is decided by its `isMutable` option, `false` when not written.
- An image in graphics memory ([`config`](config.md) is `'hardware'`) is `false`.
- It doesn't change, and there is no change notification.

Only an image that is `true` can have its pixels written. On an image that is `false`, [`setPixel()`](setpixel.md) and [`eraseColor()`](erasecolor.md) throw a `DOMException` of `NoModificationAllowedError`, and the `Promise` of [`setPixels()`](setpixels.md) is rejected with it; an image in graphics memory throws `InvalidStateError` instead. To change an image that can't be changed, first `copy({ isMutable: true })` and change the copy.

When an image that can't be changed is handed to [`Bitmap.createScaledBitmap()`](createscaledbitmap.md) and scaled to its own size, what you get is this image itself, not a new one.

## Examples

```js
const editable = await AImageDecoder.decodeBitmap('images/halves.png', { mutableRequired: true });
const gpu = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'hardware' });
console.log(editable.isMutable, gpu.isMutable);
```

**Result**: The console prints `true false`.

```js
const decoded = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const blank = Bitmap.createBitmap({ width: 4, height: 3 });
console.log(decoded.isMutable, blank.isMutable, decoded.copy({ isMutable: true }).isMutable);
```

**Result**: The console prints `false true true`.

## Corresponding Android API

`Bitmap.isMutable()`.

## See also

- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md): `mutableRequired`
- [`copy()`](copy.md): copies into an image that can be changed
- [`setPixel()`](setpixel.md), [`setPixels()`](setpixels.md), [`eraseColor()`](erasecolor.md): only work on an image that can be changed
- [`Bitmap.createScaledBitmap()`](createscaledbitmap.md)
