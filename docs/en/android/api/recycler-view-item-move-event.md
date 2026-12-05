---
type: reference
native: androidx.recyclerview.widget.ItemTouchHelper.Callback
status: partial
---

# `RecyclerViewItemMoveEvent`

**`RecyclerViewItemMoveEvent`** represents the item being dragged passing its neighbor, so that it should move from [`from`](recycler-view-item-move-event/from.md) to [`to`](recycler-view-item-move-event/to.md). The [`itemmove`](recycler-view/itemmove-event.md) event on a list is this class.

At the moment it is dispatched, the list's [`items`](recycler-view/items.md) is still the one from before the swap. After the listeners finish, the runtime decides by these rules whether to swap:

- `preventDefault()` was not called and `items` was not written: the runtime moves this item in `items` from `from` to `to`, and the row moves along with it.
- `preventDefault()` was called: no swap, and `items` is unchanged.
- `items` was written by you: what you wrote is used, and the runtime doesn't move anything.

**Inheritance**: [`Event`](../../api/event.md) → [`RecyclerViewItemEvent`](recycler-view-item-event.md) → `RecyclerViewItemMoveEvent`

## Constructor

[`RecyclerViewItemMoveEvent()`](recycler-view-item-move-event/constructor.md)

Creates a `RecyclerViewItemMoveEvent`. The list creates it itself when it dispatches `itemmove`; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](../../api/event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits properties from [`Event`](../../api/event.md); the most commonly used are `type` and `target`. All the properties in the table below are read-only, and assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`from`](recycler-view-item-move-event/from.md) <small>read-only</small> | The item's current index |
| [`to`](recycler-view-item-move-event/to.md) <small>read-only</small> | The index to move to |
| [`view`](recycler-view-item-event/view.md) <small>read-only</small> | The row being dragged. Inherited from `RecyclerViewItemEvent` |
| [`id`](recycler-view-item-event/id.md) <small>read-only</small> | The id of the item being dragged. Inherited from `RecyclerViewItemEvent` |

These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them one by one. See [Events with fields](../../api/event.md#events-with-fields).

## Which events are this class

| Object | Event |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | [`itemmove`](recycler-view/itemmove-event.md) |

It can be canceled: for the `itemmove` dispatched by the list, `cancelable` is `true`, and `preventDefault()` makes this swap not happen.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['pinned', 'a', 'b', 'c'];
list.dragDirections = ['up', 'down'];
list.addEventListener('itemmove', (e) => {
  if (e.to === 0) e.preventDefault();
});
```

**Effect**: After the rows are created in `createview` and the list is put in an activity, dragging `a`, `b`, and `c` lets them swap places with each other, but they can't be dragged above `pinned`: the swaps to index 0 are canceled.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `ItemTouchHelper.Callback.onMove(recyclerView, viewHolder, target)` | `itemmove` event |
| `viewHolder.getBindingAdapterPosition()` | `event.from` |
| `target.getBindingAdapterPosition()` | `event.to` |
| `onMove()` returning `false` | `event.preventDefault()` |
| Changing the data and calling `notifyItemMoved()` in `onMove()` | Not needed: the runtime changes `items` |

## See also

- [`itemmove`](recycler-view/itemmove-event.md): when it is dispatched
- [`RecyclerViewItemEvent`](recycler-view-item-event.md): the parent class
- [Drag to reorder and swipe to dismiss](../guides/list-drag-and-swipe.md)
