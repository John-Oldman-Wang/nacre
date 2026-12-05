---
type: reference
native: "android.graphics.drawable.BitmapDrawable#BitmapDrawable(Resources, Bitmap)"
---

# `BitmapDrawable()` constructor

The **`BitmapDrawable()`** constructor creates a [`BitmapDrawable`](../bitmap-drawable.md) from a [`Bitmap`](../bitmap.md).

## Syntax

```
new BitmapDrawable(bitmap)
```

### Parameters

**`bitmap`**

The `Bitmap` to draw, or `null`. With `null` it draws nothing, and you can write the [`bitmap`](bitmap.md) property later to put in an image. It must be passed: to create it first and give the image later, write `new BitmapDrawable(null)`. `undefined` is the same as `null`.

### Return value

A new `BitmapDrawable`: [`bitmap`](bitmap.md) is the image passed in, [`tileModeX`](tilemodex.md) and [`tileModeY`](tilemodey.md) are `null`, [`isFilterBitmap`](isfilterbitmap.md) is `true`, and [`alpha`](../drawable/alpha.md) is `1`.

### Exceptions

**`TypeError`**

- No argument passed: `Failed to construct 'BitmapDrawable': 1 argument required, but only 0 present.`
- `bitmap` is neither a `Bitmap` nor `null`: `Failed to construct 'BitmapDrawable': expected a Bitmap, got Object`.

**`DOMException` (`InvalidStateError`)**

`bitmap` has already been [`recycle()`](../bitmap/recycle.md)d: `Failed to construct 'BitmapDrawable': the bitmap has been recycled`.

## Description

The `BitmapDrawable` that is created can be written to a view right away, including while the view is free. A JS class can extend `BitmapDrawable`: `class Tiled extends BitmapDrawable {}` can be `new`ed.

## Examples

```js
const bitmap = await AImageDecoder.decodeBitmap('images/logo.png');
const d = new BitmapDrawable(bitmap);
console.log(d.bitmap === bitmap, d.isFilterBitmap);
```

**Result**: The console prints `true true`.

```js
const later = new BitmapDrawable(null);
const photo = new ImageView();
photo.drawable = later;
later.bitmap = await AImageDecoder.decodeBitmap('images/logo.png');
```

**Effect**: `photo` shows nothing at first; once decoding finishes it shows `logo.png`.

## Corresponding Android API

`new BitmapDrawable(Resources res, Bitmap bitmap)`. JS doesn't pass `Resources`: the image is scaled according to the density of the activity that shows it.

## See also

- [`bitmap`](bitmap.md): swap the image
- [`AImageDecoder.decodeDrawable()`](../a-image-decoder/decodedrawable.md): get a `BitmapDrawable` directly when decoding
