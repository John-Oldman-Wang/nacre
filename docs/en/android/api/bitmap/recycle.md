---
type: reference
native: "android.graphics.Bitmap#recycle"
---

# `Bitmap`: `recycle()` method

The **`recycle()`** method releases the memory this image's pixels take right away. After release the image can no longer be shown, and its pixels can no longer be read.

## Syntax

```
recycle()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

**`DOMException` (`InvalidStateError`)**

- A view on an activity is still showing this image: `Failed to execute 'recycle' on 'Bitmap': the bitmap is displayed by a view that is attached to an activity`.
- [`getPixels()`](getpixels.md), [`setPixels()`](setpixels.md) or [`compress()`](compress.md) hasn't finished, and the `Promise` it returned hasn't settled: `Failed to execute 'recycle' on 'Bitmap': getPixels(), setPixels() or compress() has not finished with the bitmap`. Call it again after the `Promise` settles.

In both cases the image is not released.

"Showing" means: the [`BitmapDrawable`](../bitmap-drawable.md) holding this image is written to a view that is on an activity, whether as the [`ImageView`](../image-view.md)'s [`drawable`](../image-view/drawable.md), as the view's [`background`](../view/background.md), or placed in the content of a [`RippleDrawable`](../ripple-drawable.md).

## Description

- After release, [`isRecycled`](isrecycled.md) is `true`. Read-only properties such as [`width`](width.md) and [`height`](height.md) can still be read.
- After release, reading or writing pixels, scaling, cropping, copying, encoding, creating a `BitmapDrawable`, and writing to a `BitmapDrawable`'s [`bitmap`](../bitmap-drawable/bitmap.md) all throw `InvalidStateError`; for the methods that return a `Promise`, the `Promise` is rejected with `InvalidStateError`.
- Calling `recycle()` again does nothing and doesn't throw.
- Once a view has been taken off the activity, the image it showed can be released. An image written only to free views can be released at any time; when such a view is later put on an activity, this image draws nothing, and no error is reported.
- You don't have to call `recycle()`: a `Bitmap` with no references is reclaimed automatically. `recycle()` is for when you want to take back a large image's memory right away.

## Examples

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png');
bitmap.recycle();
console.log(bitmap.isRecycled);
bitmap.recycle();
```

**Result**: The console prints `true`. The second `recycle()` doesn't throw.

```js
application.addEventListener('activitycreate', async (e) => {
  const bitmap = await AImageDecoder.decodeBitmap('images/halves.png');
  const view = new ImageView();
  view.drawable = new BitmapDrawable(bitmap);
  e.activity.contentView = view;

  try {
    bitmap.recycle();
  } catch (err) {
    console.log(err.name);
  }

  e.activity.contentView = null;
  bitmap.recycle();
  console.log(bitmap.isRecycled);
});
```

**Result**: The console first prints `InvalidStateError`: the view is on the activity, so it can't be released. After the view is taken off, the release succeeds, and then `true` is printed.

```js
const bitmap = Bitmap.createBitmap({ width: 64, height: 64 });
const encoding = bitmap.compress({ format: 'png' });
try {
  bitmap.recycle();
} catch (err) {
  console.log(err.name);
}
await encoding;
bitmap.recycle();
console.log(bitmap.isRecycled);
```

**Result**: The console first prints `InvalidStateError`: the encoding hasn't finished, so it can't be released. Once the encoding is done the release succeeds, and then `true` is printed.

## Corresponding Android API

`Bitmap.recycle()`. Java doesn't check whether the image is being shown, and when the system draws it after it is released the app crashes; here, when a view on an activity is showing this image, `InvalidStateError` is thrown and it isn't released. The same happens while `getPixels()`, `setPixels()` or `compress()` hasn't finished.

## See also

- [`isRecycled`](isrecycled.md): whether it has been released
- [`Bitmap`](../bitmap.md#recycled-bitmaps): which things still work after release
