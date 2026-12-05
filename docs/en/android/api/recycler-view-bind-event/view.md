---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#onBindViewHolder"
---

# `RecyclerViewBindEvent`: `view` property

The **`view`** read-only property is the row to fill: the view created in an earlier [`createview`](../recycler-view/createview-event.md).

## Value

A view, or `null`.

- Read-only. Assigning to it throws `TypeError`.
- When the list dispatches `bindview`, it is always a view, the very object written in `createview`, so you can compare it with `===` against views you have stored.
- The same row shows different items one after another: when scrolling, a row scrolls off screen and is then used to show another item of the same kind, and the `view` this time is the same object as last time, with a different `id`.
- The type is `View`. To use the properties of a subclass such as `TextView`, check with `instanceof` first, or record the row and its child views in a `WeakMap` in `createview`.
- When created with [`new`](constructor.md) without giving it, it is `null`.

## Examples

```js
/** @type {WeakMap<View, TextView>} */
const labels = new WeakMap();
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.addEventListener('createview', (e) => {
  const row = new LinearLayout();
  row.layout = { width: 'matchParent', height: 56 };
  const label = new TextView();
  row.addView(label);
  labels.set(row, label);
  e.view = row;
});
list.addEventListener('bindview', (e) => {
  const label = e.view === null ? undefined : labels.get(e.view);
  if (label !== undefined) label.text = String(e.id);
});
```

**Effect**: After the list is put in an activity, each row is a `LinearLayout`, and the `TextView` inside shows the item's id. When filling a row, the child view is taken directly from `labels`, without looking through `children` each time.

## Corresponding Android API

`holder.itemView` of `Adapter.onBindViewHolder(ViewHolder holder, int position)`. There is no `ViewHolder`: the row is this view, and you record its child views yourself.

## See also

- [`RecyclerViewBindEvent`](../recycler-view-bind-event.md)
- [`RecyclerViewCreateEvent`: `view`](../recycler-view-create-event/view.md): where the row comes from
