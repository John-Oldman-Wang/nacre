---
type: reference
native: android.graphics.Bitmap
status: partial
---

# `Bitmap`

**`Bitmap`** is an image held in memory: a block of width × height pixels of data. You can read its width and height, pixel format and how much memory it takes; its pixels can be read and written one at a time or a whole block at once; and it can be scaled, have a piece cut out, be copied, or be encoded into a JPEG, PNG or WebP file.

A `Bitmap` can't be written straight to a view. To show it, wrap it in a [`BitmapDrawable`](bitmap-drawable.md) and write that to an [`ImageView`](image-view.md)'s [`drawable`](image-view/drawable.md) or a view's [`background`](view/background.md).

A `Bitmap` is not a view and isn't either free or attached: you can use it as soon as you have it, any activity can show it, and the same image can be shown in many views at once. It doesn't dispatch events. Widths, heights and coordinates are in pixels, see [Units](units.md#pixels-in-images).

**Inheritance**: no parent class.

To read an image or decode to the displayed size, see the guide [Showing images](../guides/images.md).

## Constructor

It can't be created with `new`. `new Bitmap()` throws:

```
TypeError: Illegal constructor: Bitmap is created by AImageDecoder.decodeBitmap(), Bitmap.createScaledBitmap() or Bitmap.createBitmap()
```

You get a `Bitmap` from these places: [`AImageDecoder.decodeBitmap()`](a-image-decoder/decodebitmap.md) decodes an image file; [`Bitmap.createScaledBitmap()`](bitmap/createscaledbitmap.md) and [`Bitmap.createBitmap()`](bitmap/createbitmap.md) produce one from an existing `Bitmap`, and `Bitmap.createBitmap()` can also create a blank one; an existing `Bitmap`'s [`copy()`](bitmap/copy.md) makes a copy. The `BitmapDrawable` from [`AImageDecoder.decodeDrawable()`](a-image-decoder/decodedrawable.md) also holds one.

## Static methods

| Method | Description |
| --- | --- |
| [`Bitmap.createScaledBitmap()`](bitmap/createscaledbitmap.md) | Scales into a new image |
| [`Bitmap.createBitmap()`](bitmap/createbitmap.md) | Cuts a piece out of an image to make a new image, or creates a blank image |

## Instance properties

Facts about this image, all read-only:

| Property | Description |
| --- | --- |
| [`width`](bitmap/width.md) <small>read-only</small> | Width, in pixels |
| [`height`](bitmap/height.md) <small>read-only</small> | Height, in pixels |
| [`config`](bitmap/config.md) <small>read-only</small> | The pixel format |
| [`byteCount`](bitmap/bytecount.md) <small>read-only</small> | How many bytes the pixel data takes |
| [`allocationByteCount`](bitmap/allocationbytecount.md) <small>read-only</small> | How many bytes were allocated for the pixel data |
| [`isMutable`](bitmap/ismutable.md) <small>read-only</small> | Whether the pixels can be changed |
| [`isPremultiplied`](bitmap/ispremultiplied.md) <small>read-only</small> | Whether the color components are premultiplied by the alpha |
| [`hasAlpha`](bitmap/hasalpha.md) <small>read-only</small> | Whether it has alpha |
| [`isRecycled`](bitmap/isrecycled.md) <small>read-only</small> | Whether the pixel memory has been released |

Used when showing:

| Property | Description |
| --- | --- |
| [`density`](bitmap/density.md) | Pixels per inch: decides how large one pixel of the image is on the screen |

## Instance methods

Reading and writing pixels:

| Method | Description |
| --- | --- |
| [`getPixel()`](bitmap/getpixel.md) | Reads the color of one pixel |
| [`getPixels()`](bitmap/getpixels.md) | Reads all the pixels of an area |
| [`setPixel()`](bitmap/setpixel.md) | Changes the color of one pixel |
| [`setPixels()`](bitmap/setpixels.md) | Replaces the pixels of an area with the given data |
| [`eraseColor()`](bitmap/erasecolor.md) | Changes the whole image to one color |

Copying, encoding and releasing:

| Method | Description |
| --- | --- |
| [`copy()`](bitmap/copy.md) | Copies into a new image, optionally in another format or changeable |
| [`compress()`](bitmap/compress.md) | Encodes into a JPEG, PNG or WebP file |
| [`recycle()`](bitmap/recycle.md) | Releases the memory the pixels take right away |

## Pixel data

The pixels that [`getPixels()`](bitmap/getpixels.md) reads and [`setPixels()`](bitmap/setpixels.md) writes are a byte array: reading gives a `Uint8ClampedArray`, and writing also accepts a `Uint8Array`.

- Each pixel is 4 bytes, red, green, blue and alpha in that order, each 0–255. Alpha 0 is fully transparent and 255 is opaque.
- The color components are not multiplied by alpha: a semi-transparent red is `255, 0, 0, 128`.
- Colors are expressed in sRGB.
- The pixels are laid out row after row: starting from the top-left corner, first the first row from left to right, then the second row. In an area of width `w`, the pixel in column `x` and row `y` starts at index `(y * w + x) * 4`.
- The format is the same whatever the image's [`config`](bitmap/config.md) is.

This is the same layout as the Web's `ImageData.data`, so code that processes `ImageData` can be used on this array directly.

## Mutable bitmaps

Only an image whose [`isMutable`](bitmap/ismutable.md) is `true` can have its pixels written. A blank image created by [`Bitmap.createBitmap({ width, height })`](bitmap/createbitmap.md) can be changed; a decoded image can't by default. To change one, write `mutableRequired: true` when decoding, or make a changeable copy with [`copy({ isMutable: true })`](bitmap/copy.md).

The pixels of an image in graphics memory (`config` is `'hardware'`) can be neither read nor written; after copying it to `'argb8888'` they can.

When you change an image that is being shown, the views showing it redraw by themselves; there is no need to tell them.

## Recycled bitmaps

After [`recycle()`](bitmap/recycle.md), the image's pixels are gone and [`isRecycled`](bitmap/isrecycled.md) is `true`. Then:

- Read-only properties such as `width` and `height` can still be read.
- Reading or writing pixels, scaling, cropping, copying, encoding, creating a `BitmapDrawable`, and writing to a `BitmapDrawable`'s `bitmap` all throw a `DOMException` of `InvalidStateError` (for the methods that return a `Promise`, the `Promise` is rejected), and the error says `the bitmap has been recycled`.
- If it was already written to a view that wasn't on an activity at the time, the view draws nothing for this image when it is later put on an activity, and no error is reported.

You don't have to call `recycle()`: a `Bitmap` with no references is reclaimed automatically.

## Examples

### Reading an image's size and a pixel

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
console.log(bitmap.width, bitmap.height, bitmap.config);
console.log(bitmap.getPixel(5, 5));
```

**Result**: When `assets/images/halves.png` is a 40 × 30 PNG, red on the left half and blue on the right half, the console first prints `40 30 argb8888`, then `#ff0000`.

### Making a thumbnail

```js
const photo = await AImageDecoder.decodeBitmap('images/halves.png');
const thumb = Bitmap.createScaledBitmap(photo, { width: 20, height: 15 });
const view = new ImageView();
view.drawable = new BitmapDrawable(thumb);
console.log(thumb.width, thumb.height);
```

**Result**: The console prints `20 15`. After `view` is put in an activity it shows this thumbnail.

### Turning an image gray and saving it as a file

```js
const photo = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const data = await photo.getPixels();
for (let i = 0; i < data.length; i += 4) {
  const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
  data[i] = gray;
  data[i + 1] = gray;
  data[i + 2] = gray;
}
const result = photo.copy({ isMutable: true });
await result.setPixels(data);
console.log(result.getPixel(5, 5), result.getPixel(35, 25));

const fs = application.fileSystem;
await fs.writeBytes(fs.files + '/gray.png', await result.compress({ format: 'png' }));
```

**Result**: The console prints `#4c4c4c #1d1d1d`: the red left half became dark gray, and the blue right half an even darker gray. `photo` doesn't change. The app's `files` directory has a new `gray.png`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `bitmap.getWidth()` / `getHeight()` | `bitmap.width` / `bitmap.height` |
| `bitmap.getConfig()` == `Bitmap.Config.ARGB_8888` | `bitmap.config === 'argb8888'` |
| `bitmap.hasAlpha()` | `bitmap.hasAlpha` |
| `bitmap.setDensity(DisplayMetrics.DENSITY_MEDIUM)` | `bitmap.density = 160` |
| `bitmap.setDensity(Bitmap.DENSITY_NONE)` | `bitmap.density = null` |
| `bitmap.getPixel(x, y)` (returns an ARGB integer) | `bitmap.getPixel(x, y)` (returns a `'#rrggbb'` string) |
| `bitmap.getPixels(pixels, 0, w, x, y, w, h)` (ARGB integers) | `await bitmap.getPixels({ x, y, width: w, height: h })` (RGBA bytes) |
| `bitmap.setPixels(pixels, 0, w, x, y, w, h)` | `await bitmap.setPixels(data, { x, y, width: w, height: h })` |
| `bitmap.setPixel(x, y, Color.RED)` | `bitmap.setPixel(x, y, '#ff0000')` |
| `bitmap.eraseColor(Color.WHITE)` | `bitmap.eraseColor('#ffffff')` |
| `bitmap.copy(Bitmap.Config.ARGB_8888, true)` | `bitmap.copy({ config: 'argb8888', isMutable: true })` |
| `bitmap.compress(Bitmap.CompressFormat.JPEG, 90, out)` | `await bitmap.compress({ format: 'jpeg', quality: 0.9 })` |
| `Bitmap.createScaledBitmap(src, w, h, true)` | `Bitmap.createScaledBitmap(src, { width: w, height: h })` |
| `Bitmap.createBitmap(src, x, y, w, h)` | `Bitmap.createBitmap(src, { x, y, width: w, height: h })` |
| `Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)` | `Bitmap.createBitmap({ width: w, height: h })` |
| `imageView.setImageBitmap(bitmap)` | `imageView.drawable = new BitmapDrawable(bitmap)` |

## See also

- [`AImageDecoder`](a-image-decoder.md): decodes an image file into a `Bitmap`
- [`BitmapDrawable`](bitmap-drawable.md): shows a `Bitmap` in a view
- [`Blob`](blob.md): the file content [`compress()`](bitmap/compress.md) gives
- [`writeBytes()`](file-system/writebytes.md): saves an encoded image as a file
- [Colors](colors.md): the color strings `getPixel()`, `setPixel()` and `eraseColor()` use
- [Units](units.md#pixels-in-images): why an image's size is in pixels
- [Showing images](../guides/images.md)
