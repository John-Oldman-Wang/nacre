---
type: reference
native: "android.graphics.drawable.BitmapDrawable#setBitmap"
---

# `BitmapDrawable`: `bitmap` property

The **`bitmap`** property is the [`Bitmap`](../bitmap.md) the `BitmapDrawable` draws.

## Value

A `Bitmap`, or `null`.

- Readable: yes. What you read back is the object you wrote.
- Writable: yes.
- Default: the image passed at construction.
- `null`: draws nothing.
- After you swap the image, every view using this `BitmapDrawable` draws the new image. When the view's width and height are `'wrapContent'`, the view's size follows the new image.
- It changes only when JS writes it, so there is no change notification.

### Invalid values

- Neither a `Bitmap` nor `null`: throws `TypeError`, for example `bitmap: expected a Bitmap, got "x"`.
- An image that has already been [`recycle()`](../bitmap/recycle.md)d: throws a `DOMException` of `InvalidStateError`, `bitmap: the bitmap has been recycled`.
- After a throw the value doesn't change. `undefined` is the same as `null`.

## Examples

```js
const small = await AImageDecoder.decodeBitmap('images/halves.png', { targetSampleSize: 2 });
const full = await AImageDecoder.decodeBitmap('images/halves.png');
const d = new BitmapDrawable(small);
d.bitmap = full;
console.log(d.bitmap === full);
```

**Result**: The console prints `true`.

```js
const d = new BitmapDrawable(null);
const view = new ImageView();
view.drawable = d;
AImageDecoder.decodeBitmap('images/logo.png').then((bitmap) => {
  d.bitmap = bitmap;
});
```

**Effect**: `view` shows nothing at first, and shows `logo.png` once decoding finishes.

## Corresponding Android API

`BitmapDrawable.setBitmap(Bitmap)` and `getBitmap()`. Java's `setBitmap()` exists only from Android 12; JS's `bitmap` can be written on Android 11 too.

## See also

- [`BitmapDrawable()`](constructor.md): give the image at construction
- [`Bitmap`](../bitmap.md)
