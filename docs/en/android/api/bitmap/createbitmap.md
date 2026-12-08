---
type: reference
native: "android.graphics.Bitmap#createBitmap"
---

# `Bitmap.createBitmap()` static method

The **`Bitmap.createBitmap()`** static method gives a new [`Bitmap`](../bitmap.md): either a rectangle cut out of an image, or a blank image of a given size.

## Syntax

```
Bitmap.createBitmap(src, { x, y, width, height })
Bitmap.createBitmap({ width, height })
Bitmap.createBitmap({ width, height, config })
```

When the first argument is a `Bitmap`, a block is cut out of it; when it is any other object, a blank image is created.

### Parameters

When cutting out a block:

**`src`**

The `Bitmap` to cut from.

**`options.x`**, **`options.y`**

The position of the cut block's top-left corner on `src`, an integer 0 or greater, in pixels. A fraction has its fractional part dropped. Required.

**`options.width`**, **`options.height`**

The width and height of the cut block, an integer greater than 0, in pixels. Required. `x + width` can't exceed `src`'s width, and `y + height` can't exceed `src`'s height.

When creating a blank image:

**`options.width`**, **`options.height`**

The new image's width and height, an integer greater than 0, in pixels. A fraction has its fractional part dropped. Required.

**`options.config`** <small>optional</small>

The new image's pixel format, one of the values of [`config`](config.md). Defaults to `'argb8888'`. `'rgba1010102'` can only be written from Android 13. It can't be `'hardware'`: the pixels of an image in graphics memory can't be written, so a blank one could never be drawn on. To get an image in graphics memory, create and draw it in another format first, then [`copy({ config: 'hardware' })`](copy.md) it.

### Return value

When cutting out a block: a `Bitmap` whose width and height are `width` × `height` and whose content is the pixels of that block of `src`. The original image doesn't change.

When creating a blank image: a new `Bitmap` whose width and height are `width` × `height`, every pixel fully transparent ([`getPixel()`](getpixel.md) reads `'#00000000'`), and which can be changed ([`isMutable`](ismutable.md) is `true`). Draw on it with [`setPixel()`](setpixel.md), [`setPixels()`](setpixels.md) and [`eraseColor()`](erasecolor.md).

The method is synchronous: it returns directly, not a `Promise`.

### Exceptions

Every error message starts with `Failed to execute 'createBitmap' on 'Bitmap': `; only the second half is written below.

**`TypeError`**

- No argument passed: `1 argument required, but only 0 present.`
- Only `src` passed when cutting: `2 arguments required, but only 1 present.`
- The first argument is neither a `Bitmap` nor an object, for example `5`: `expected an object, got 5`.
- When cutting, the second argument is not an object, for example passing by position like Java, `createBitmap(src, 20, 0, 20, 30)`: `parameter 2 is not of type 'object'.`
- A member is missing: `required member x is undefined.` A blank image missing its width or height gives this one too, for example `required member height is undefined.`
- A member is not a finite number: `x: expected a finite number, got "a"`.
- `config` is a name that isn't recognized: `config has no value "argb"; expected one of: alpha8 / rgb565 / argb4444 / argb8888 / rgbaF16 / hardware / rgba1010102`. On Android 12 and earlier, `rgba1010102` isn't among the names listed.
- A blank image with `config: 'hardware'`: `a blank bitmap cannot have config 'hardware' (it would have no pixels to write); create it with another config and copy({ config: 'hardware' }) it`.

**`RangeError`**

- `x` or `y` is negative: `y: expected an integer not less than 0, got -1`.
- `width` or `height` is not greater than 0: `width: expected an integer greater than 0, got 0`.
- The cut block goes beyond `src`: `the area (30, 0, 20 × 30) is outside the bitmap (40 × 30)`.
- There isn't enough memory: `message` starts with `out of memory`, without the first half above.

**`DOMException` (`InvalidStateError`)**

`src` has already been [`recycle()`](recycle.md)d: `the bitmap has been recycled`.

## Description

When you only want part of an image, you can also use the `crop` of [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) at decoding time, decoding only that block without first decoding the whole image.

## Examples

```js
const photo = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const right = Bitmap.createBitmap(photo, { x: 20, y: 0, width: 20, height: 30 });
console.log(right.width, right.height, right.getPixel(1, 1));
```

**Result**: When `assets/images/halves.png` is a 40 × 30 image, red on the left and blue on the right, the console prints `20 30 #0000ff`.

```js
const blank = Bitmap.createBitmap({ width: 4, height: 3 });
console.log(blank.width, blank.height, blank.config, blank.isMutable, blank.getPixel(0, 0));
```

**Result**: The console prints `4 3 argb8888 true #00000000`: a 4 × 3 image, fully transparent, that can be changed.

## Corresponding Android API

- `Bitmap.createBitmap(Bitmap source, int x, int y, int width, int height)`: the position and size are written as an options object. For an area outside the range, Java throws `IllegalArgumentException`; here it throws `RangeError`.
- `Bitmap.createBitmap(int width, int height, Bitmap.Config config)`: the size and format are written as an options object. Java requires `config`; here it defaults to `'argb8888'`. For `Bitmap.Config.HARDWARE` Java throws `IllegalArgumentException`; here it throws `TypeError`.

## See also

- [`Bitmap.createScaledBitmap()`](createscaledbitmap.md): scales
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md): use `crop` when decoding to decode only a block
- [`eraseColor()`](erasecolor.md), [`setPixels()`](setpixels.md): draw on a blank image
- [`copy()`](copy.md): copies into another format
