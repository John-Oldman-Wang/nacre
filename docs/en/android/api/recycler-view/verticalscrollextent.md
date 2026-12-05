---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#computeVerticalScrollExtent"
---

# `RecyclerView`: `verticalScrollExtent` read-only property

The **`verticalScrollExtent`** read-only property is how much of the list is visible vertically, in [dp](../units.md).

## Value

A number, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is `null` while the view is free.
- When the content is longer than the list, it is smaller than [`verticalScrollRange`](verticalscrollrange.md), and the ratio of the two is the proportion of the whole scrollbar that the thumb takes up.
- When the rows differ in height, it is estimated from the rows that were laid out.
- There is no change event. When the list's size changes, [`layoutchange`](../view/layoutchange-event.md) is dispatched; read it again in its listener.

## Examples

```js
const list = new RecyclerView();
list.addEventListener('layoutchange', () => {
  const range = list.verticalScrollRange;
  const extent = list.verticalScrollExtent;
  if (range === null || extent === null || range === 0) return;
  console.log('thumb takes up', Math.round((extent / range) * 100) + '%');
});
```

**Effect**: After the list is put in an activity and laid out, the console prints the percentage of the scrollbar the thumb should take up.

## Corresponding Android API

`RecyclerView.computeVerticalScrollExtent()`. Java returns pixels; here it is converted to dp.

## See also

- [`verticalScrollOffset`](verticalscrolloffset.md), [`verticalScrollRange`](verticalscrollrange.md)
