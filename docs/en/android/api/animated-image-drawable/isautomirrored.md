---
type: reference
native: "android.graphics.drawable.AnimatedImageDrawable#setAutoMirrored"
---

# `AnimatedImageDrawable`: `isAutoMirrored` property

The **`isAutoMirrored`** property says whether the animated image is drawn flipped left to right when a view showing it lays out right to left. Turn it on for animated images that point somewhere (an arrow moving forward, for example), so that they point the other way in interfaces written right to left, such as Arabic and Hebrew.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time, including while it isn't in any view.
- Default: `false`.
- `true`: when the [`layoutDirection`](../view/layoutdirection.md) of a view showing it works out to right to left (it says `'rtl'`, or it follows a system language written right to left), the animated image is drawn flipped left to right; left to right, it is drawn as is.
- `false`: drawn as is, whatever the direction.
- An animated image has a single `isAutoMirrored`, shared by every view using it, like [`repeatCount`](repeatcount.md). Each view decides from its own direction whether to flip it: the same animated image can be flipped in one view and drawn as is in another.
- Only JS changes it, so there is no change event.
- The flip on the screen is **not verified on a device**.

### Invalid values

No error. The value is converted to a boolean as truthy or falsy: `0` gives `false`, and `'false'` gives `true`.

## Examples

```js
async function walkingArrow() {
  // The file is at assets/images/arrow.gif in the project, and the arrow moves right
  const d = await AImageDecoder.decodeDrawable('images/arrow.gif');
  if (d instanceof AnimatedImageDrawable) {
    d.isAutoMirrored = true;
    console.log(d.isAutoMirrored);
  }
}
walkingArrow();
```

**Effect**: The console prints `true`. Once this animated image is written to a view whose `layoutDirection` is `'rtl'`, the arrow moves left. The flip is **not verified on a device**.

## Corresponding Android API

`AnimatedImageDrawable.setAutoMirrored(boolean)` and `isAutoMirrored()`.

## See also

- [`View`: `layoutDirection`](../view/layoutdirection.md): which direction a view lays out in
- [`BitmapDrawable`: `isAutoMirrored`](../bitmap-drawable/isautomirrored.md): the same property for still images
