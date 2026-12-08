---
type: reference
native: "android.graphics.Bitmap#getPixels"
---

# `Bitmap`: `getPixels()` method

The **`getPixels()`** method reads all the pixels of a rectangular area of the image and gives a byte array. Without an area it reads the whole image.

## Syntax

```
getPixels()
getPixels(rect)
```

### Parameters

**`rect`** <small>optional</small>

The area to read, `{ x, y, width, height }`, in pixels. All four members are required. `x` and `y` are the position of the area's top-left corner, and `width` and `height` are its width and height. All are integers: a fraction has its fractional part dropped, and a number in a string is converted as usual. The area must lie entirely inside the image: `x` and `y` are not less than 0, `x + width` doesn't exceed [`width`](width.md), and `y + height` doesn't exceed [`height`](height.md).

When it isn't passed, or is `null` or `undefined`, the whole image is read.

### Return value

A `Promise` that fulfills with a new `Uint8ClampedArray` whose length is the area's width × height × 4.

For the array's format, see [Pixel data](../bitmap.md#pixel-data): each pixel is four bytes, red, green, blue and alpha in that order, the color components are not multiplied by alpha, and the rows follow one after another. The format is the same whatever the image's [`config`](config.md) is: an `'rgb565'` image also reads as four bytes per pixel, with alpha 255.

Each call gives a new array. Changing the array doesn't change the image.

### Exceptions

Nothing is thrown on the spot. In the cases below the `Promise` is rejected, and each error message starts with `Failed to execute 'getPixels' on 'Bitmap': `; only the second half is written below.

**`TypeError`**

- `rect` is not an object: `rect: expected an object { x, y, width, height }, got "all"`.
- `rect` is missing a member: `rect: required member height is undefined.`
- A member of `rect` is not a finite number: `rect.x: expected a finite number, got "a"`.

**`RangeError`**

- The width or height of `rect` is not greater than 0: `rect.width: expected an integer greater than 0, got 0`.
- The area goes beyond the image, including a negative `x` or `y`: `the area (39, 0, 2 × 1) is outside the bitmap (40 × 30)`.
- There isn't enough memory: `message` starts with `out of memory`, without the first half above.

**`DOMException` (`InvalidStateError`)**

- The image has already been [`recycle()`](recycle.md)d: `the bitmap has been recycled`.
- The image is in graphics memory (`config` is `'hardware'`): `the pixels of a bitmap with config 'hardware' are not readable`.

## Description

- The pixels are read in the background, and the UI keeps responding while you wait.
- Until the returned `Promise` settles, this image's [`recycle()`](recycle.md) throws `InvalidStateError`.
- For an image in graphics memory, first [`copy()`](copy.md) it to `'argb8888'`, then read the copy.
- After you change the array you read, you can hand it as is to [`setPixels()`](setpixels.md) to write it into an image that can be changed.
- When you only need the color of a pixel or two, use [`getPixel()`](getpixel.md): it returns a color string directly, with no `Promise` to wait for.

## Examples

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const data = await bitmap.getPixels();
console.log(data.length);
console.log(data[0], data[1], data[2], data[3]);
console.log(data[39 * 4], data[39 * 4 + 1], data[39 * 4 + 2], data[39 * 4 + 3]);
```

**Result**: When `assets/images/halves.png` is a 40 × 30 image, red on the left half and blue on the right half, the console prints `4800`, `255 0 0 255` and `0 0 255 255` in turn. The leftmost pixel of the first row is red, and the rightmost (column 39) is blue.

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const part = await bitmap.getPixels({ x: 19, y: 2, width: 2, height: 1 });
console.log(Array.from(part).join(','));
```

**Result**: The console prints `255,0,0,255,0,0,255,255`. Column 19 is the last column of the left half, red; column 20 is blue.

## Corresponding Android API

`Bitmap.getPixels(int[] pixels, int offset, int stride, int x, int y, int width, int height)`. The differences:

- Java writes the colors into an `int[]` the caller provides, one ARGB integer per pixel; here a new `Uint8ClampedArray` is returned, four bytes per pixel, in the order red, green, blue, alpha.
- There is no `offset` or `stride`: in the array each row follows straight after the previous one.
- The area is written as a `rect` object, and leaving it out means the whole image.
- Java reads synchronously on the calling thread; here it reads in the background and returns a `Promise`.
- For an image in graphics memory or a released image Java throws `IllegalStateException`, and for an out-of-bounds area it throws `IllegalArgumentException`; here these are `InvalidStateError` and `RangeError` respectively.

## See also

- [Pixel data](../bitmap.md#pixel-data): the array's format
- [`setPixels()`](setpixels.md): writes an array of the same format into the image
- [`getPixel()`](getpixel.md): reads one pixel's color string
