---
type: reference
native: "android.widget.TextView#setTextSize"
---

# `TextView`: `textSize` property

The **`textSize`** property is the size of the text, in dp, written as the size when the system font size is at its default.

## Value

A number, 0 or greater, which can be fractional.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `14`.
- When [`fontScaling`](fontscaling.md) is `true` (the default), the text size scales with the font size the user sets in the system settings, and from Android 14 the scaling isn't proportional: large text is scaled less; when it is `false`, the text size is fixed at this number of dp.
- What you read back is the number you wrote, and it doesn't change with the system's font size. For the text size actually used to draw, read [`resolvedTextSize`](resolvedtextsize.md).
- When [`autoSize`](autosize.md) isn't `null`, it determines the text size and `textSize` has no effect; after `autoSize` is set back to `null`, `textSize` takes effect again, including a value written while `autoSize` was on.

### Invalid values

- Not a finite number (`'abc'`, `NaN`, `undefined`): throws `TypeError`, for example `textSize: expected a finite number, got "abc"`.
- A negative number: throws `RangeError`, for example `textSize: -1 is negative; expected 0 or more`.
- After a throw the value doesn't change. A number in a string is converted as usual: `'16'` gives 16.

## Examples

```js
const title = new TextView();
title.text = 'Title';
title.textSize = 28;
console.log(title.textSize);
```

**Result**: The console prints `28`. After being put in an activity, with the system font size at its default, the text is drawn at 28 dp.

```js
const price = new TextView();
price.textSize = 30;
price.fontScaling = false;
```

**Effect**: No matter how large the user makes the system font, `price`'s text is drawn at 30 dp.

## Corresponding Android API

`TextView.setTextSize(int unit, float size)` and `getTextSize()`. When `fontScaling` is `true` it is like setting with `COMPLEX_UNIT_SP`, and when `false`, with `COMPLEX_UNIT_DIP`. The number of pixels `getTextSize()` returns corresponds to `resolvedTextSize` (converted to dp).

## See also

- [`fontScaling`](fontscaling.md): whether the text size follows the system's font size
- [`resolvedTextSize`](resolvedtextsize.md): the text size actually used to draw
- [Units](../units.md#text-size-dp-following-the-systems-font-size)
