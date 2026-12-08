---
type: reference
native: "android.graphics.Bitmap#copy"
---

# `Bitmap`: `copy()` method

The **`copy()`** method copies this image into a new [`Bitmap`](../bitmap.md). The copy can have a different pixel format, and it can be made changeable.

## Syntax

```
copy()
copy(options)
```

### Parameters

**`options`** <small>optional</small>

Settings for the copy. Not passing it, passing `null`, or a member being `undefined` all mean that item isn't written.

**`options.config`**

The new image's pixel format, one of the values of [`config`](config.md). When not written, it is the same as this image's; when this image's `config` is `null`, it is `'argb8888'`. `'rgba1010102'` can only be written from Android 13.

- An image in graphics memory (`'hardware'`) can't have its pixels read or written; copied to `'argb8888'`, it can.
- With `'hardware'`, the new image is in graphics memory and can't be changed.

**`options.isMutable`**

A boolean, whether the new image can be changed, see [`isMutable`](ismutable.md). Defaults to `false`. Converted by truthiness: `1` gives `true`.

### Return value

A new `Bitmap` with the same width and height as this image, its pixels stored in the new format. The new image and the original don't affect each other: changing the new image leaves the original unchanged.

The method is synchronous: it returns the new image directly, not a `Promise`.

### Exceptions

Every error message starts with `Failed to execute 'copy' on 'Bitmap': `; only the second half is written below.

**`TypeError`**

- `options` is not an object: `parameter 1 is not of type 'object'.`
- `config` is a name that isn't recognized: `config has no value "x"; expected one of: alpha8 / rgb565 / argb4444 / argb8888 / rgbaF16 / hardware / rgba1010102`. On Android 12 and earlier, `rgba1010102` isn't among the names listed.
- `config: 'hardware'` together with `isMutable: true`: `a bitmap with config 'hardware' cannot be mutable; give another config`.

**`RangeError`**

There isn't enough memory: `out of memory: cannot allocate the copy`, without the first half above.

**`DOMException` (`InvalidStateError`)**

The image has already been [`recycle()`](recycle.md)d: `the bitmap has been recycled`.

## Description

- A decoded image can't be changed by default. To change its pixels, first `copy({ isMutable: true })` and change the copy.
- The new image takes its own memory. When you no longer use the original, you can [`recycle()`](recycle.md) it to take the memory back right away.

## Examples

```js
const photo = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const same = photo.copy();
const editable = photo.copy({ isMutable: true });
console.log(same === photo, same.config, same.isMutable, editable.isMutable);
editable.eraseColor('#00ff00');
console.log(photo.getPixel(0, 0), editable.getPixel(0, 0));
```

**Result**: The console first prints `false argb8888 false true`: `copy()` gives a new image in the same format as the original, which can't be changed by default. Then it prints `#ff0000 #00ff00`: changing the copy leaves the original unchanged.

```js
const gpu = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'hardware' });
const readable = gpu.copy({ config: 'argb8888' });
console.log(readable.config, readable.getPixel(0, 0));
```

**Result**: The console prints `argb8888 #ff0000`. The pixels of an image in graphics memory can't be read; after copying it to `'argb8888'` they can.

## Corresponding Android API

`Bitmap.copy(Bitmap.Config config, boolean isMutable)`. The differences:

- Java requires both arguments; here they are written as `options`, a missing `config` means the original's format, and a missing `isMutable` means `false`.
- `Bitmap.Config.ARGB_8888` is written `'argb8888'`, and so on, see [`config`](config.md).
- When Java can't make the copy it returns `null`; here it throws `RangeError`.
- When `config` is `HARDWARE` and `isMutable` is `true`, Java throws `IllegalArgumentException`; here it throws `TypeError`.

## See also

- [`isMutable`](ismutable.md): whether the image can be changed
- [`config`](config.md): the pixel format
- [`setPixels()`](setpixels.md): writes pixels into an image that can be changed
