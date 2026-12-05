---
type: reference
native: "android.view.View#setPaddingRelative"
---

# `View`: `paddingTop` property

The **`paddingTop`** property is the padding on the top side of the view, in [dp](../units.md): the distance left between the view's content (text, images, child views) and the view's top edge.

## Value

A number, which can be fractional or negative.

- Readable: yes. What you read back is the dp number you wrote, not the number after conversion to pixels.
- Writable: yes. It can be written while the view is free.
- Default: `0`. For all views, including `TextView`.
- When the view is in an activity, writing takes effect right away, and the system lays out again.
- When handed to the system, it is converted to whole pixels by the activity's density: rounded, and a non-zero value is at least 1 pixel. When the user changes the system's display size and the density changes, the runtime sets it again with the new density, and the dp number you read back doesn't change.
- Padding counts toward the view's size: a `LinearLayout` with no children, in a vertical `LinearLayout`, lays out to a height that is exactly the sum of the top and bottom paddings.

### Invalid values

- The value is converted with `Number()`: `'8'` gives 8, and `null` gives 0.
- When the result of the conversion is not a finite number (`NaN`, `Infinity`, `undefined`, `'abc'`): throws `TypeError`, for example `paddingTop: expected a finite number, got NaN`. The value doesn't change.

## Examples

```js
const card = new LinearLayout();
card.orientation = 'vertical';
card.paddingTop = 12.5;
card.paddingStart = 16;
card.paddingEnd = 16;
card.paddingBottom = 12;
console.log(card.paddingTop);
```

**Result**: The console prints `12.5`. After it is put into an activity, `card`'s children start to be laid out 12.5 dp from the top edge and 16 dp from the start side.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  activity.contentView = root;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
  });
});
```

**Effect**: An activity's content fills the whole screen by default, including under the status bar. `root` is inset by the height of the system bars, so the children are laid out starting below the status bar and never end up under the navigation bar. See [Avoiding the system bars and the cutout](../../guides/window-insets.md).

## Corresponding Android API

`View.setPaddingRelative(int start, int top, int end, int bottom)` and `getPaddingTop()`. Java sets all four sides at once, in pixels; here each of the four sides is a property, in dp, and writing one side leaves the other three unchanged.

## See also

- [`paddingBottom`](paddingbottom.md), [`paddingStart`](paddingstart.md), [`paddingEnd`](paddingend.md): the other three sides
- [`layout`](layout.md): margin (the distance between a view and its parent or sibling views) is written in `layout.margin`
- [Units](../units.md): dp and pixels
