---
type: reference
native: android.graphics.ImageDecoder.ImageInfo
---

# `AImageDecoder.ImageInfo` static property

The **`AImageDecoder.ImageInfo`** static property is the class of the result of [`AImageDecoder.decodeHeader()`](decodeheader.md). An `ImageInfo` records an image's width and height, its type, and whether it is animated.

## Value

A class.

- Readable: yes.
- Writable: no.
- It can't be created with `new`. `new AImageDecoder.ImageInfo()` throws `TypeError: Illegal constructor: AImageDecoder.ImageInfo is created by AImageDecoder.decodeHeader()`.
- It is used to tell whether an object is a result of `decodeHeader()`: `info instanceof AImageDecoder.ImageInfo`.

### The fields of `ImageInfo`

An `ImageInfo` is the result as of the moment of reading, and all three fields are read-only; assigning to them throws `TypeError`:

| Field | Type | Description |
| --- | --- | --- |
| `size` | `{ width, height }` | The image's width and height, in pixels. The object is frozen |
| `mimeType` | A string | The image's type, for example `'image/png'`, `'image/gif'` |
| `isAnimated` | A boolean | Whether it is an animated image: a multi-frame GIF is `true`, and an image with only one frame such as a PNG is `false` |

## Examples

```js
const info = await AImageDecoder.decodeHeader('images/spin.gif');
console.log(info instanceof AImageDecoder.ImageInfo);
console.log(info.size.width + '×' + info.size.height, info.mimeType, info.isAnimated);
```

**Result**: When `assets/images/spin.gif` is an 8 × 8 animated image, the console first prints `true`, then `8×8 image/gif true`.

## Corresponding Android API

`ImageDecoder.ImageInfo`. Java's `getSize()`, `getMimeType()` and `isAnimated()` are the fields `size`, `mimeType` and `isAnimated` in JS; `size` is `{ width, height }`, not a `Size` object. Java's `ImageInfo` can be used only inside the `OnHeaderDecodedListener` callback, while JS's `ImageInfo` can always be read.

## See also

- [`AImageDecoder.decodeHeader()`](decodeheader.md): reads the start of the image and gives an `ImageInfo`
