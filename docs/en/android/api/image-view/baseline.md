---
type: reference
native: "android.widget.ImageView#setBaseline"
---

# `ImageView`: `baseline` property

The **`baseline`** property is the distance from the image's baseline to the top edge of the view, in [dp](../units.md). The baseline is the horizontal line a line of text sits on: the bottoms of letters such as `a` and `x` rest on it. A baseline-aligned row (a horizontal [`LinearLayout`](../linear-layout.md) whose [`isBaselineAligned`](../linear-layout/isbaselinealigned.md) is `true`) moves the image so that this line meets the baseline of the text beside it, and the icon and the text line up.

## Value

A number, 0 or more, which can be fractional; or `null`.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put in an activity.
- Default: `null`: the image has no baseline. A baseline-aligned row doesn't place it by baseline, and it sits at the top of the row.
- With a number, the line that many dp below the view's top edge lands on the text's baseline. Measured: with `8`, the image's top edge is 8 dp above the baseline of the text beside it.
- It is measured from the view's top edge and includes [`paddingTop`](../view/paddingtop.md).
- When [`baselineAlignBottom`](baselinealignbottom.md) is `true`, that takes precedence and the value written here has no effect.
- Only JS changes it, so there is no change event.

### Invalid values

- A negative number: throws `RangeError`, for example `baseline: -1 is negative`.
- Not a finite number (`'abc'`, `NaN`): throws `TypeError`, for example `baseline: expected a finite number, got "abc"`.
- After a throw the value doesn't change. `undefined` is the same as `null`. A number in a string is converted as usual: `'8'` gives 8.

## Examples

```js
const row = new LinearLayout();
const label = new TextView();
label.text = 'Mg';
label.textSize = 30;
const icon = new ImageView();
icon.drawable = new ColorDrawable('#0000ff');
icon.layout = { width: 20, height: 20 };
icon.baseline = 8;
row.addView(label);
row.addView(icon);
console.log(icon.baseline);
```

**Result**: The console prints `8`. After `row` is put in an activity, the line 8 dp below the blue square's top edge lines up with the baseline of `Mg`.

## Corresponding Android API

`ImageView.setBaseline(int)` and `getBaseline()`. Java's unit is pixels, and no baseline is written -1; here the unit is dp, and no baseline is written `null`. Java's `getBaseline()` reads the view's height when `baselineAlignBottom` is `true`; here, the value you wrote is read back.

## See also

- [`baselineAlignBottom`](baselinealignbottom.md): use the image's bottom edge as the baseline
- [`LinearLayout`: `isBaselineAligned`](../linear-layout/isbaselinealigned.md): whether a row aligns by baseline
- [`TextView`: `baseline`](../text-view/baseline.md): where a text view's baseline is
