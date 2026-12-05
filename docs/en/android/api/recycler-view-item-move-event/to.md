---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onMove"
---

# `RecyclerViewItemMoveEvent`: `to` property

The **`to`** read-only property is the index the dragged item is to move to: the current index of the item it just passed.

## Value

An integer, 0 or greater.

- Read-only. Assigning to it throws `TypeError`.
- When dragging down it is greater than [`from`](from.md), and when dragging up it is less than `from`.
- When the listener neither canceled nor wrote `items`, the runtime moves the item to `to`: afterward `items[to]` is that item. When the drag is released, the item stops at the `to` of the last `itemmove`, and the relative order of the other items is unchanged.
- When created with [`new`](constructor.md) without giving it, it is `0`.

## Examples

```js
/** @type {string[]} */
const order = ['a', 'b', 'c', 'd'];
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = order;
list.dragDirections = ['up', 'down'];
list.addEventListener('itemmove', (e) => {
  const [moved] = order.splice(e.from, 1);
  order.splice(e.to, 0, moved);
  list.items = order;
});
```

**Effect**: After the rows are created in `createview` and the list is put in an activity, when an item is dragged, the listener maintains `order` itself and then writes it to `items`. Because the listener wrote `items`, the runtime no longer moves anything, and the order on screen matches `order`.

## Corresponding Android API

`target.getBindingAdapterPosition()` in `ItemTouchHelper.Callback.onMove(RecyclerView recyclerView, ViewHolder viewHolder, ViewHolder target)`.

## See also

- [`from`](from.md)
- [`itemmove`](../recycler-view/itemmove-event.md)
- [`RecyclerViewItemMoveEvent`](../recycler-view-item-move-event.md)
