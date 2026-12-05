---
type: reference
native: "android.widget.TextView#getLineCount"
---

# `TextView`: `lineCount` property

The read-only **`lineCount`** property is the number of lines the text lays out into after layout.

## Value

An integer, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is `null` while the view is free. It is also `null` after the view is put in an activity and before the first layout. It becomes `null` again when the view is taken out of the activity.
- It counts both the `\n` line breaks in the text and the automatic wrapping when the width doesn't fit.
- It doesn't exceed [`maxLines`](maxlines.md): three lines of text with `maxLines = 2` read `2`.
- It doesn't count the empty lines [`minLines`](minlines.md) pads out: one line of text with `minLines = 2` reads `1`.
- After the text, text size or width changes, it doesn't become the new value until the system lays out again. When the size of the view changes as a result, [`layoutchange`](../view/layoutchange-event.md) is dispatched; read it in that callback.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const body = new TextView();
  body.text = 'Line one\nLine two\nLine three';
  console.log(body.lineCount);
  body.addEventListener('layoutchange', () => {
    console.log(body.lineCount);
  });
  root.addView(body);
  e.activity.contentView = root;
});
```

**Result**: The console first prints `null` (not yet in an activity), and after layout prints `3`.

```js
const tip = new TextView();
tip.text = 'A tip that may be quite long';
tip.maxLines = 3;
tip.addEventListener('layoutchange', () => {
  if (tip.lineCount === 3) console.log('The tip may be truncated');
});
```

**Effect**: When `tip` is put in an activity and, after layout, fills exactly 3 lines, the console prints `The tip may be truncated`.

## Corresponding Android API

`TextView.getLineCount()`. Java returns 0 before layout; in JS it is `null`, to tell it apart from laying out into 0 lines.

## See also

- [`maxLines`](maxlines.md): the maximum number of lines to show
- [`baseline`](baseline.md): the position of the first line's baseline
- [`layoutchange`](../view/layoutchange-event.md): the position or size changed after layout
