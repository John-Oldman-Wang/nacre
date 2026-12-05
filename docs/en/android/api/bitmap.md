---
type: reference
native: android.graphics.Bitmap
status: partial
---

# `Bitmap`

**`Bitmap`** is a decoded image: a block of width × height pixels of data, held in memory. You can read its width and height, pixel format and how much memory it takes, and you can also read the color of a single pixel, scale it, and cut out a piece.

A `Bitmap` can't be written straight to a view. To show it, wrap it in a [`BitmapDrawable`](bitmap-drawable.md) and write that to an [`ImageView`](image-view.md)'s [`drawable`](image-view/drawable.md) or a view's [`background`](view/background.md).

A `Bitmap` is not a view and isn't either free or attached: you can use it as soon as you have it, any activity can show it, and the same image can be shown in many views at once. It doesn't dispatch events. Widths, heights and coordinates are in pixels, see [Units](units.md#pixels-in-images).

**Inheritance**: no parent class.

To read an image or decode to the displayed size, see the guide [Showing images](../guides/images.md).

## Constructor

It can't be created with `new`. `new Bitmap()` throws:

```
TypeError: Illegal constructor: Bitmap is created by AImageDecoder.decodeBitmap(), Bitmap.createScaledBitmap() or Bitmap.createBitmap()
```

You get a `Bitmap` from one of three places: [`AImageDecoder.decodeBitmap()`](a-image-decoder/decodebitmap.md) decodes an image file, and [`Bitmap.createScaledBitmap()`](bitmap/createscaledbitmap.md) and [`Bitmap.createBitmap()`](bitmap/createbitmap.md) produce one from an existing `Bitmap`. The `BitmapDrawable` from [`AImageDecoder.decodeDrawable()`](a-image-decoder/decodedrawable.md) also holds one.

## Static methods

| Method | Description |
| --- | --- |
| [`Bitmap.createScaledBitmap()`](bitmap/createscaledbitmap.md) | Scales into a new image |
| [`Bitmap.createBitmap()`](bitmap/createbitmap.md) | Cuts a piece out of an image to make a new image |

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

| Method | Description |
| --- | --- |
| [`getPixel()`](bitmap/getpixel.md) | Reads the color of one pixel |
| [`recycle()`](bitmap/recycle.md) | Releases the memory the pixels take right away |

## Recycled bitmaps

After [`recycle()`](bitmap/recycle.md), the image's pixels are gone and [`isRecycled`](bitmap/isrecycled.md) is `true`. Then:

- Read-only properties such as `width` and `height` can still be read.
- Reading pixels, scaling, cropping, creating a `BitmapDrawable`, and writing to a `BitmapDrawable`'s `bitmap` all throw a `DOMException` of `InvalidStateError`, and the error says `the bitmap has been recycled`.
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

## Corresponding Android API

| Java | JS |
| --- | --- |
| `bitmap.getWidth()` / `getHeight()` | `bitmap.width` / `bitmap.height` |
| `bitmap.getConfig()` == `Bitmap.Config.ARGB_8888` | `bitmap.config === 'argb8888'` |
| `bitmap.hasAlpha()` | `bitmap.hasAlpha` |
| `bitmap.setDensity(DisplayMetrics.DENSITY_MEDIUM)` | `bitmap.density = 160` |
| `bitmap.setDensity(Bitmap.DENSITY_NONE)` | `bitmap.density = null` |
| `bitmap.getPixel(x, y)` (returns an ARGB integer) | `bitmap.getPixel(x, y)` (returns a `'#rrggbb'` string) |
| `Bitmap.createScaledBitmap(src, w, h, true)` | `Bitmap.createScaledBitmap(src, { width: w, height: h })` |
| `Bitmap.createBitmap(src, x, y, w, h)` | `Bitmap.createBitmap(src, { x, y, width: w, height: h })` |
| `imageView.setImageBitmap(bitmap)` | `imageView.drawable = new BitmapDrawable(bitmap)` |

## See also

- [`AImageDecoder`](a-image-decoder.md): decodes an image file into a `Bitmap`
- [`BitmapDrawable`](bitmap-drawable.md): shows a `Bitmap` in a view
- [Units](units.md#pixels-in-images): why an image's size is in pixels
- [Showing images](../guides/images.md)
