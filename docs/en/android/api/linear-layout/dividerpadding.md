---
type: reference
native: "android.widget.LinearLayout#setDividerPadding"
---

# `LinearLayout`: `dividerPadding` property

The **`dividerPadding`** property is how far in each of the two ends of a divider is inset, in [dp](../units.md). In a column the dividers are horizontal lines and their left and right ends are inset; in a row they are vertical lines and their top and bottom ends are inset.

## Value

A number, in dp, which can be fractional.

- Readable: yes. What you read back is the value you wrote; `4.5` reads back as `4.5`.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity.
- Default: `0`.
- The value you write is converted with `Number()`: `null` gives 0.

Invalid values (the value doesn't change):

- A value that can't be converted to a finite number throws `TypeError`: `dividerPadding: expected a finite number, got NaN`.
- A negative number throws `RangeError`: `dividerPadding: -1 is negative`.

It can only be seen when [`showDividers`](showdividers.md) draws dividers, and a newly created `LinearLayout` has no divider graphic, so after writing it no change can be seen on the screen. **Not verified on a device.**

## Examples

```js
const list = new LinearLayout();
list.orientation = 'vertical';
list.showDividers = ['middle'];
list.dividerPadding = 16;
console.log(list.dividerPadding);
```

**Result**: The console prints `16`.

## Corresponding Android API

`LinearLayout.setDividerPadding(int)` and `getDividerPadding()`. Java's unit is pixels; here it is dp.

## See also

- [`showDividers`](showdividers.md): where to draw dividers
