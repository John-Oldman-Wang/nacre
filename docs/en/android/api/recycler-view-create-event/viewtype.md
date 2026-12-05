---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#onCreateViewHolder"
---

# `RecyclerViewCreateEvent`: `viewType` property

The **`viewType`** property is the kind of row the list wants.

## Value

A string.

- Read-only. Assigning to it throws `TypeError`.
- When the list dispatches `createview`, it is the `viewType` written for the item to be shown in [`items`](../recycler-view/items.md). An item written as just an id has `'default'`.
- Rows with the same `viewType` are reused for each other, and rows of different kinds aren't. So the listener creates rows that look different by `viewType`.
- When created with [`new`](constructor.md) without giving it, it is `''`.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [{ id: 'top', viewType: 'banner' }, 'a', 'b'];
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: e.viewType === 'banner' ? 160 : 56 };
  e.view = cell;
});
```

**Effect**: After the list is put in an activity, the row for the `top` item is 160 dp tall, and the rows for `a` and `b` are 56 dp tall.

## Corresponding Android API

The `viewType` parameter of `Adapter.onCreateViewHolder(ViewGroup parent, int viewType)`. In Java it is the integer returned by `getItemViewType()`; here it is the string written in `items`.

## See also

- [`RecyclerViewCreateEvent`](../recycler-view-create-event.md)
- [`items`](../recycler-view/items.md): where each item's `viewType` is written
