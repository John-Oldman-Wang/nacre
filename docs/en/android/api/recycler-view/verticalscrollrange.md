---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#computeVerticalScrollRange"
---

# `RecyclerView`: `verticalScrollRange` read-only property

The **`verticalScrollRange`** read-only property is how long the list's content is vertically in total, in [dp](../units.md).

## Value

A number, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is `null` while the view is free.
- It is accurate when the rows are all the same height. On a Pixel 6 (Android 17), a vertical list of 100 items of 64 dp each read `6400`.
- When the rows differ in height, it is estimated from the rows that were laid out. How it is estimated is decided by the layout manager's [`smoothScrollbarEnabled`](../linear-layout-manager/smoothscrollbarenabled.md).
- It is `0` on a horizontal list.
- There is no change event. Read it again after adding or removing items or scrolling.

## Examples

```js
const list = new RecyclerView();
list.addEventListener('layoutchange', () => {
  console.log(list.verticalScrollRange, list.verticalScrollExtent);
});
```

**Effect**: After the list is put in an activity, after each layout, the console prints the total length of the content and the visible length, in dp.

## Corresponding Android API

`RecyclerView.computeVerticalScrollRange()`. Java returns pixels; here it is converted to dp.

## See also

- [`verticalScrollOffset`](verticalscrolloffset.md), [`verticalScrollExtent`](verticalscrollextent.md)
