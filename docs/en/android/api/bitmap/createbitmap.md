---
type: reference
native: "android.graphics.Bitmap#createBitmap"
---

# `Bitmap.createBitmap()` static method

The **`Bitmap.createBitmap()`** static method cuts a rectangle out of an image and gives a new [`Bitmap`](../bitmap.md). The original image doesn't change.

## Syntax

```
Bitmap.createBitmap(src, { x, y, width, height })
```

### Parameters

**`src`**

The `Bitmap` to cut from.

**`options.x`**, **`options.y`**

The position of the cut block's top-left corner on `src`, an integer 0 or greater, in pixels. A fraction has its fractional part dropped. Required.

**`options.width`**, **`options.height`**

The width and height of the cut block, an integer greater than 0, in pixels. Required. `x + width` can't exceed `src`'s width, and `y + height` can't exceed `src`'s height.

### Return value

A `Bitmap` whose width and height are `width` × `height` and whose content is the pixels of that block of `src`.

The method is synchronous: it returns directly, not a `Promise`.

### Exceptions

Every error message starts with `Failed to execute 'createBitmap' on 'Bitmap': `; only the second half is written below.

**`TypeError`**

- Too few arguments, for example only `src` passed: `2 arguments required, but only 1 present.`
- `src` is not a `Bitmap`: `expected a Bitmap, got Object`.
- The second argument is not an object, for example passing by position like Java, `createBitmap(src, 20, 0, 20, 30)`: `parameter 2 is not of type 'object'.`
- A member is missing: `required member x is undefined.`
- A member is not a finite number: `x: expected a finite number, got "a"`.

**`RangeError`**

- `x` or `y` is negative: `y: expected an integer not less than 0, got -1`.
- `width` or `height` is not greater than 0: `width: expected an integer greater than 0, got 0`.
- The block goes beyond `src`: `the area (30, 0, 20 × 30) is outside the bitmap (40 × 30)`.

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

## Corresponding Android API

`Bitmap.createBitmap(Bitmap source, int x, int y, int width, int height)`. The position and size are written as an options object. For an area outside the range, Java throws `IllegalArgumentException`; here it throws `RangeError`.

## See also

- [`Bitmap.createScaledBitmap()`](createscaledbitmap.md): scales
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md): use `crop` when decoding to decode only a block
