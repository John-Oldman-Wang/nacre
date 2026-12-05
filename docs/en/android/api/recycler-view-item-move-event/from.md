---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onMove"
---

# `RecyclerViewItemMoveEvent`: `from` property

The **`from`** read-only property is the index in [`items`](../recycler-view/items.md) where the dragged item is now.

## Value

An integer, 0 or greater.

- Read-only. Assigning to it throws `TypeError`.
- When the list dispatches `itemmove`, `items` hasn't changed yet, and `items[from]` is the item being dragged.
- While the finger keeps dragging without letting go, `itemmove` comes once for each item passed. If the previous one swapped places, this time's `from` is the previous time's [`to`](to.md). On a Pixel 6 (Android 17), dragging `i1` at index 1 down, the first `itemmove` had `from` 1 and `to` 2.
- When created with [`new`](constructor.md) without giving it, it is `0`.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c', 'd'];
list.dragDirections = ['up', 'down'];
list.addEventListener('itemmove', (e) => {
  console.log(list.items[e.from] === e.id, e.from, '→', e.to);
});
```

**Effect**: After the rows are created in `createview` and the list is put in an activity, dragging `a` down past two items makes the console print `true 0 → 1` and `true 1 → 2` in turn. `items` hasn't changed at dispatch, so `items[from]` is always the item being dragged.

## Corresponding Android API

`viewHolder.getBindingAdapterPosition()` in `ItemTouchHelper.Callback.onMove(RecyclerView recyclerView, ViewHolder viewHolder, ViewHolder target)`.

## See also

- [`to`](to.md)
- [`RecyclerViewItemMoveEvent`](../recycler-view-item-move-event.md)
