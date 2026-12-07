---
type: reference
native: "android.graphics.drawable.BitmapDrawable#setAutoMirrored"
---

# `BitmapDrawable`: `isAutoMirrored` property

The **`isAutoMirrored`** property says whether the image is drawn flipped left to right when the view using it lays out right to left. Turn it on for icons that point somewhere, such as arrows and back buttons, so that they point the other way in interfaces written right to left, such as Arabic and Hebrew.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time, whether or not the `BitmapDrawable` is used on a view.
- Default: `false`.
- `true`: when the view's [`layoutDirection`](../view/layoutdirection.md) works out to right to left (it says `'rtl'`, or it follows a system language written right to left), the image is drawn flipped left to right; left to right, it is drawn as is.
- `false`: drawn as is, whatever the direction.
- When one `BitmapDrawable` is used on several views, each view decides from its own direction whether to flip it.
- Only JS changes it, so there is no change event.
- The flip on the screen is **not verified on a device**.

### Invalid values

No error. The value is converted to a boolean as truthy or falsy: `0` gives `false`, and `'false'` gives `true`.

## Examples

```js
async function backButton() {
  // The file is at assets/images/arrow-back.png in the project, and the arrow points left
  const bitmap = await AImageDecoder.decodeBitmap('images/arrow-back.png');
  const arrow = new BitmapDrawable(bitmap);
  arrow.isAutoMirrored = true;
  const button = new ImageView();
  button.drawable = arrow;
  button.layoutDirection = 'rtl';
  console.log(arrow.isAutoMirrored);
}
backButton();
```

**Effect**: The console prints `true`. After `button` is put in an activity, the arrow is flipped left to right and points right. **Not verified on a device.**

## Corresponding Android API

`BitmapDrawable.setAutoMirrored(boolean)` and `isAutoMirrored()`.

## See also

- [`View`: `layoutDirection`](../view/layoutdirection.md): which direction a view lays out in
- [`RippleDrawable`: `isAutoMirrored`](../ripple-drawable/isautomirrored.md)
- [`AnimatedImageDrawable`: `isAutoMirrored`](../animated-image-drawable/isautomirrored.md)
