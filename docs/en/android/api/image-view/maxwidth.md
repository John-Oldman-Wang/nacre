---
type: reference
native: "android.widget.ImageView#setMaxWidth"
---

# `ImageView`: `maxWidth` property

The **`maxWidth`** property is how wide the view can be at most when [`adjustViewBounds`](adjustviewbounds.md) adjusts the view's size to the image's ratio, in [dp](../units.md).

## Value

A number, 0 or greater, which can be fractional; or `null`.

- Readable: yes. What you read back is the number of dp you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`, no limit on the width.
- It only takes effect when `adjustViewBounds` is `true`. When it is `false`, writing it doesn't affect layout.
- When the width is held back by it, the height shrinks with it following the image's aspect ratio.
- When handed to the system it is rounded to whole pixels, and a nonzero value is at least 1 pixel. See [Units](../units.md#fractions).

Measured on a Pixel 6 (Android 17): for an image 400 × 300 pixels with a [`density`](../bitmap/density.md) of 160, with `adjustViewBounds` `true`, `maxWidth` 50, and both width and height `'wrapContent'`, the view is laid out at 49.90 × 37.33 dp: the width is 50 dp rounded to whole pixels, and the height shrinks with the width following the image's 4:3.

### Invalid values

- Not a finite number (`'abc'`, `NaN`): throws `TypeError`, for example `maxWidth: expected a finite number, got "abc"`.
- A negative number: throws `RangeError`, for example `maxWidth: expected a number not less than 0, got -1`.
- After a throw the value doesn't change. A number in a string is converted as usual: `'50'` gives 50. `undefined` is the same as `null`.

## Examples

```js
const thumb = new ImageView();
thumb.layout = { width: 'wrapContent', height: 'wrapContent' };
thumb.adjustViewBounds = true;
thumb.maxWidth = 120;
console.log(thumb.maxWidth);
```

**Result**: The console prints `120`. After being put in an activity and given a `drawable`, when the image is naturally wider than 120 dp, the view is 120 dp wide and its height shrinks proportionally.

## Corresponding Android API

`ImageView.setMaxWidth(int)` and `getMaxWidth()`. Java's unit is pixels; here it is dp. Java uses `Integer.MAX_VALUE` for no limit; here it is `null`.

## See also

- [`maxHeight`](maxheight.md): limits the height
- [`adjustViewBounds`](adjustviewbounds.md): adjusts the view's size to the image's ratio
