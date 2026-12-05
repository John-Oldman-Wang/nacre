---
type: reference
native: "android.view.View#setPaddingRelative"
---

# `View`: `paddingBottom` property

The **`paddingBottom`** property is the padding on the bottom side of the view, in [dp](../units.md): the distance left between the view's content (text, images, child views) and the view's bottom edge.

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
- When the result of the conversion is not a finite number (`NaN`, `Infinity`, `undefined`, `'abc'`): throws `TypeError`, for example `paddingBottom: expected a finite number, got NaN`. The value doesn't change.

## Examples

```js
const footer = new LinearLayout();
footer.paddingBottom = 24;
footer.paddingTop = 8;
console.log(footer.paddingBottom, footer.paddingTop);
```

**Result**: The console prints `24 8`. After it is put into an activity, `footer`'s children have 8 dp above them and 24 dp below.

```js
const box = new LinearLayout();
box.paddingBottom = 20;
try {
  // @ts-expect-error The type check doesn't allow undefined
  box.paddingBottom = undefined;
} catch (err) {
  console.log(err instanceof TypeError);
}
console.log(box.paddingBottom);
```

**Result**: The console prints `true` first and then `20`: a value that can't be converted to a number throws `TypeError`, and the original value doesn't change.

## Corresponding Android API

`View.setPaddingRelative(int start, int top, int end, int bottom)` and `getPaddingBottom()`. Java sets all four sides at once, in pixels; here each of the four sides is a property, in dp, and writing one side leaves the other three unchanged.

## See also

- [`paddingTop`](paddingtop.md), [`paddingStart`](paddingstart.md), [`paddingEnd`](paddingend.md): the other three sides
- [`layout`](layout.md): margin (the distance between a view and its parent or sibling views) is written in `layout.margin`
- [Units](../units.md): dp and pixels
