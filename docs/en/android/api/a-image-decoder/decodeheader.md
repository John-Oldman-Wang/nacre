---
type: reference
native: "android.graphics.ImageDecoder.OnHeaderDecodedListener#onHeaderDecoded"
---

# `AImageDecoder.decodeHeader()` static method

The **`AImageDecoder.decodeHeader()`** static method reads only the start of an image to get its width and height, its type, and whether it is animated. It doesn't decode pixels.

## Syntax

```
AImageDecoder.decodeHeader(input)
```

### Parameters

**`input`**

Where the image comes from, one of these:

- A string: a path relative to the project's `assets/` directory. When the file is at `<project>/assets/images/photo.png`, write `'images/photo.png'`.
- A [`Blob`](../../../api/blob.md).
- An `ArrayBuffer`, a typed array (such as `Uint8Array`) or a `DataView`. A typed array or `DataView` reads only the range of bytes it can see.

### Return value

A `Promise` that fulfills with an [`AImageDecoder.ImageInfo`](imageinfo.md):

- `size`: `{ width, height }`, the image's width and height, in pixels.
- `mimeType`: the image's type, for example `'image/png'`.
- `isAnimated`: whether it is an animated image.

### Exceptions

Nothing is thrown on the spot. In the cases below the `Promise` is rejected:

**`TypeError`**

- No argument passed: `Failed to execute 'decodeHeader' on 'AImageDecoder': 1 argument required, but only 0 present.`
- `input` is none of the above (a number, a plain object, `null`, `undefined`, a boolean): for example `Failed to execute 'decodeHeader' on 'AImageDecoder': expected a Blob, an ArrayBuffer, a typed array or a path in assets/, got 42`.

**`Error`**

When the system can't read the image, the `Promise` is rejected with an `Error` whose `name` is the exception name the system gave:

- `'FileNotFoundException'`: there is no such file in `assets/`.
- `'DecodeException'`: the content isn't a recognizable image.

## Examples

```js
const info = await AImageDecoder.decodeHeader('images/halves.png');
console.log(info.size.width, info.size.height, info.mimeType, info.isAnimated);
```

**Result**: When `assets/images/halves.png` is a 40 × 30 PNG, the console prints `40 30 image/png false`.

```js
const bytes = new Blob(['not an image']);
try {
  await AImageDecoder.decodeHeader(bytes);
} catch (err) {
  console.log(err.name);
}
```

**Result**: The console prints `DecodeException`.

## Corresponding Android API

Java has no separate method for reading the header; you read `ImageDecoder.ImageInfo` inside the `OnHeaderDecodedListener` of `ImageDecoder.decodeDrawable(source, listener)`. JS's `decodeHeader()` stops once it has the `ImageInfo` and doesn't decode pixels. The source is passed directly, with no need to call `ImageDecoder.createSource()` first.

## See also

- [`AImageDecoder.ImageInfo`](imageinfo.md): the three fields of the result
- [`AImageDecoder.decodeBitmap()`](decodebitmap.md): once you know the size, decode at the size you need
- [Showing images](../../guides/images.md)
