---
type: reference
native: "android.graphics.drawable.BitmapDrawable#setAntiAlias"
---

# `BitmapDrawable`: `isAntiAlias` property

The **`isAntiAlias`** property says whether the edges of the image are drawn smooth when it is rotated or drawn at a slant.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time, whether or not the `BitmapDrawable` is used on a view.
- Default: `false`.
- `true`: slanted edges are drawn smooth.
- `false`: slanted edges show stair-step jaggies.
- It only makes a difference when the image is rotated by an angle that isn't a multiple of 90 degrees, or skewed; for example when the view's [`rotation`](../view/rotation.md) is 8 degrees.
- It only affects the four edges of the image, not its inside: whether the inside is smooth when scaled is up to [`isFilterBitmap`](isfilterbitmap.md).
- Only JS changes it, so there is no change event.
- What each value looks like on the screen is **not verified on a device**.

### Invalid values

No error. The value is converted to a boolean as truthy or falsy: `0` gives `false`, and `'false'` gives `true`.

## Examples

```js
async function tiltedPhoto() {
  // The file is at assets/images/photo.jpg in the project
  const bitmap = await AImageDecoder.decodeBitmap('images/photo.jpg');
  const photo = new BitmapDrawable(bitmap);
  photo.isAntiAlias = true;
  const card = new ImageView();
  card.drawable = photo;
  card.rotation = 8;
  console.log(photo.isAntiAlias);
}
tiltedPhoto();
```

**Effect**: The console prints `true`. After `card` is put in an activity, the photo is tilted 8 degrees and its four edges are smooth slanted lines without jaggies. **Not verified on a device.**

## Corresponding Android API

`BitmapDrawable.setAntiAlias(boolean)` and `hasAntiAlias()`.

## See also

- [`isFilterBitmap`](isfilterbitmap.md): whether to interpolate when scaling
- [`View`: `rotation`](../view/rotation.md): rotate a view by an angle
