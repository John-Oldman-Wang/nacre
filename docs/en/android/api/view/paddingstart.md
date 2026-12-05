---
type: reference
native: "android.view.View#setPaddingRelative"
---

# `View`: `paddingStart` property

The **`paddingStart`** property is the padding on the start side of the view, in [dp](../units.md): the distance left between the view's content (text, images, child views) and the view's start side.

## Value

A number, which can be fractional or negative.

- Readable: yes. What you read back is the dp number you wrote, not the number after conversion to pixels.
- Writable: yes. It can be written while the view is free.
- Default: `0`. For all views, including `TextView`.
- The start side follows the writing direction: it is the left when the system language is written left to right, and the right in right-to-left languages such as Arabic and Hebrew. See [Units](../units.md#left-and-right-versus-start-and-end).
- When the view is in an activity, writing takes effect right away, and the system lays out again.
- When handed to the system, it is converted to whole pixels by the activity's density: rounded, and a non-zero value is at least 1 pixel. When the user changes the system's display size and the density changes, the runtime sets it again with the new density, and the dp number you read back doesn't change.
- Padding counts toward the view's size: a `LinearLayout` with no children, in a vertical `LinearLayout`, lays out to a height that is exactly the sum of the top and bottom paddings.

### Invalid values

- The value is converted with `Number()`: `'8'` gives 8, and `null` gives 0.
- When the result of the conversion is not a finite number (`NaN`, `Infinity`, `undefined`, `'abc'`): throws `TypeError`, for example `paddingStart: expected a finite number, got NaN`. The value doesn't change.

## Examples

```js
const item = new TextView();
item.text = 'Settings';
item.paddingStart = 16;
item.paddingEnd = 16;
console.log(item.paddingStart);
```

**Result**: The console prints `16`. After it is put into an activity, the text is 16 dp from both the left and right edges of `item` (in left-to-right languages the start side is the left).

```js
const indented = new LinearLayout();
// @ts-expect-error The type check requires a number
indented.paddingStart = '24';
console.log(indented.paddingStart);
```

**Result**: The console prints `24`: the string is converted to a number by `Number()`.

## Corresponding Android API

`View.setPaddingRelative(int start, int top, int end, int bottom)` and `getPaddingStart()`. Java sets all four sides at once, in pixels; here each of the four sides is a property, in dp, and writing one side leaves the other three unchanged.

## See also

- [`paddingEnd`](paddingend.md), [`paddingTop`](paddingtop.md), [`paddingBottom`](paddingbottom.md): the other three sides
- [`layout`](layout.md): margin (the distance between a view and its parent or sibling views) is written in `layout.margin`
- [Units](../units.md): dp and pixels
