---
type: reference
native: "android.view.View#setPaddingRelative"
---

# `View`: `paddingEnd` property

The **`paddingEnd`** property is the padding on the end side of the view, in [dp](../units.md): the distance left between the view's content (text, images, child views) and the view's end side.

## Value

A number, which can be fractional or negative.

- Readable: yes. What you read back is the dp number you wrote, not the number after conversion to pixels.
- Writable: yes. It can be written while the view is free.
- Default: `0`. For all views, including `TextView`.
- The end side follows the writing direction: it is the right when the system language is written left to right, and the left in right-to-left languages such as Arabic and Hebrew. See [Units](../units.md#left-and-right-versus-start-and-end).
- When the view is in an activity, writing takes effect right away, and the system lays out again.
- When handed to the system, it is converted to whole pixels by the activity's density: rounded, and a non-zero value is at least 1 pixel. When the user changes the system's display size and the density changes, the runtime sets it again with the new density, and the dp number you read back doesn't change.
- Padding counts toward the view's size: a `LinearLayout` with no children, in a vertical `LinearLayout`, lays out to a height that is exactly the sum of the top and bottom paddings.

### Invalid values

- The value is converted with `Number()`: `'8'` gives 8, and `null` gives 0.
- When the result of the conversion is not a finite number (`NaN`, `Infinity`, `undefined`, `'abc'`): throws `TypeError`, for example `paddingEnd: expected a finite number, got NaN`. The value doesn't change.

## Examples

```js
const row = new LinearLayout();
row.paddingStart = 16;
row.paddingEnd = 8;
console.log(row.paddingEnd);
```

**Result**: The console prints `8`. After it is put into an activity, `row`'s children are laid out within a range 16 dp from the start side and 8 dp from the end side.

```js
const tag = new TextView();
tag.text = 'New';
// @ts-expect-error The type check requires a number
tag.paddingEnd = null;
console.log(tag.paddingEnd);
```

**Result**: The console prints `0`: `null` is converted to 0 by `Number(null)`.

## Corresponding Android API

`View.setPaddingRelative(int start, int top, int end, int bottom)` and `getPaddingEnd()`. Java sets all four sides at once, in pixels; here each of the four sides is a property, in dp, and writing one side leaves the other three unchanged.

## See also

- [`paddingStart`](paddingstart.md), [`paddingTop`](paddingtop.md), [`paddingBottom`](paddingbottom.md): the other three sides
- [`layout`](layout.md): margin (the distance between a view and its parent or sibling views) is written in `layout.margin`
- [Units](../units.md): dp and pixels
