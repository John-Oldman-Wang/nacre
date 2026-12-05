---
type: reference
native: "androidx.recyclerview.widget.GridLayoutManager#setSpanCount"
---

# `GridLayoutManager`: `spanCount` property

The **`spanCount`** property is how many cells per row the grid has. When laid out horizontally, it is how many cells per column.

## Value

An integer, 1 or greater.

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the truncated value. The value is converted with `Number()`, and a fractional number is truncated toward zero: `'4'` gives 4.
- Default: none. It must be given at construction.
- When the list has no left or right padding and the row's width is written as `'matchParent'`, each cell's width is the list's width divided by `spanCount`. A row is as tall as the tallest cell in it.
- When the list using it is in an activity, a change immediately lays it out again.
- How many cells an item takes is decided by [`spanSizes`](spansizes.md). A value in `spanSizes` larger than `spanCount` is laid out as filling a whole row.

On a Pixel 6 (Android 17): with `spanCount` 3, each cell is a third of the list's width, and item 4 is laid out at the start of the second row; changing it to 2 while the list is in an activity immediately makes it two cells per row.

### Invalid values

- Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `spanCount: expected a finite number, got "x"`.
- Less than 1 after truncation: throws `RangeError`, for example `spanCount: expected an integer not less than 1, got 0`.
- After a throw the value doesn't change.

## Examples

```js
const grid = new GridLayoutManager({ spanCount: 3 });
const list = new RecyclerView();
list.layoutManager = grid;
grid.spanCount = 2;
console.log(grid.spanCount);
```

**Result**: The console prints `2`. When `list` is in an activity, the grid immediately becomes two cells per row.

## Corresponding Android API

`GridLayoutManager.setSpanCount(int)` and `getSpanCount()`.

## See also

- [`spanSizes`](spansizes.md): how many cells an item takes
