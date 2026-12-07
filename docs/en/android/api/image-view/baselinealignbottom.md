---
type: reference
native: "android.widget.ImageView#setBaselineAlignBottom"
---

# `ImageView`: `baselineAlignBottom` property

The **`baselineAlignBottom`** property says whether the bottom edge of the view is used as the image's baseline. In a baseline-aligned row, the image's bottom edge lands on the baseline of the text beside it, sitting on that line the way letters do.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put in an activity.
- Default: `false`.
- `true`: the bottom edge is the baseline; it takes precedence and [`baseline`](baseline.md) is ignored. Measured: in a horizontal [`LinearLayout`](../linear-layout.md), the image's bottom edge lands on the baseline of the text beside it.
- `false`: the baseline is where `baseline` says; when `baseline` is `null`, the image has no baseline.
- Only JS changes it, so there is no change event.

### Invalid values

There are no invalid values: the value you write is converted with `Boolean()`. Writing `1` gives `true`, writing `''` or `null` gives `false`, and writing the string `'false'` gives `true`.

## Examples

```js
const row = new LinearLayout();
const label = new TextView();
label.text = 'New messages';
label.textSize = 20;
const dot = new ImageView();
dot.drawable = new ColorDrawable('#ff3b30');
dot.layout = { width: 8, height: 8 };
dot.baselineAlignBottom = true;
row.addView(label);
row.addView(dot);
console.log(dot.baselineAlignBottom);
```

**Result**: The console prints `true`. After `row` is put in an activity, the red dot's bottom edge lands on the baseline of "New messages".

## Corresponding Android API

`ImageView.setBaselineAlignBottom(boolean)` and `getBaselineAlignBottom()`.

## See also

- [`baseline`](baseline.md): the distance from the baseline to the top edge
- [`LinearLayout`: `isBaselineAligned`](../linear-layout/isbaselinealigned.md): whether a row aligns by baseline
