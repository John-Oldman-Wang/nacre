---
type: reference
native: "android.widget.TextView#getBaseline"
---

# `TextView`: `baseline` property

The read-only **`baseline`** property is the distance from the baseline of the first line of text to the top edge of the view after layout, in dp. The baseline is the horizontal line a line of text is set on: the bottoms of letters like `a` and `x` rest on it, and the lower parts of `g` and `y` extend below it.

## Value

A number, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is `null` while the view is free. It is also `null` after the view is put in an activity and before the first layout. It becomes `null` again when the view is taken out of the activity.
- It is measured from the top edge of the view and includes [`paddingTop`](../view/paddingtop.md).
- When [`firstBaselineToTopHeight`](firstbaselinetotopheight.md) is written, it is approximately the number you wrote, differing by less than 1 pixel.
- After the text size, typeface or padding changes, it doesn't become the new value until the system lays out again. When the size of the view changes as a result, [`layoutchange`](../view/layoutchange-event.md) is dispatched; read it in that callback.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const price = new TextView();
  price.text = '¥ 128';
  price.textSize = 28;
  price.addEventListener('layoutchange', () => {
    const frame = price.frame;
    const baseline = price.baseline;
    if (frame === null || baseline === null) return;
    console.log('The baseline is ' + baseline + ' dp below the top edge of the view and ' + (frame.height - baseline) + ' dp above the bottom edge');
  });
  root.addView(price);
  e.activity.contentView = root;
});
```

**Result**: After layout, the console prints the distance from the first line's baseline to the top edge and to the bottom edge; both are greater than 0.

To align the baseline of a piece of text with another view, read this value and work out the position; to set the baseline at a position directly, write `firstBaselineToTopHeight`.

## Corresponding Android API

`TextView.getBaseline()`. Java returns pixels and returns -1 before layout; in JS it is dp and is `null` before layout.

## See also

- [`firstBaselineToTopHeight`](firstbaselinetotopheight.md): set how far the first line's baseline is from the top edge
- [`lastBaselineToBottomHeight`](lastbaselinetobottomheight.md): set how far the last line's baseline is from the bottom edge
- [`lineCount`](linecount.md): how many lines were laid out
