---
type: reference
native: androidx.recyclerview.widget.ItemTouchHelper.Callback
status: partial
---

# `RecyclerViewItemEvent`

**`RecyclerViewItemEvent`** represents the user starting or finishing a drag or swipe of an item in the list. The [`itemdragstart`](recycler-view/itemdragstart-event.md), [`itemdragend`](recycler-view/itemdragend-event.md), [`itemswipestart`](recycler-view/itemswipestart-event.md), and [`itemswipeend`](recycler-view/itemswipeend-event.md) events on a list are this class. It carries the row [`view`](recycler-view-item-event/view.md) being dragged or swiped and the [`id`](recycler-view-item-event/id.md) of that item.

It is also the base class of the other event objects for dragging and swiping: [`RecyclerViewItemOffsetEvent`](recycler-view-item-offset-event.md) (each frame), [`RecyclerViewItemMoveEvent`](recycler-view-item-move-event.md) (swapping places), and [`RecyclerViewItemDismissEvent`](recycler-view-item-dismiss-event.md) (swiped away). They all carry `view` and `id`.

**Inheritance**: [`Event`](../../api/event.md) → `RecyclerViewItemEvent`

For how to make a list support drag to reorder and swipe to delete, see the guide [Drag to reorder and swipe to dismiss](../guides/list-drag-and-swipe.md).

## Constructor

[`RecyclerViewItemEvent()`](recycler-view-item-event/constructor.md)

Creates a `RecyclerViewItemEvent`. The list creates it itself when it dispatches these events; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](../../api/event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits properties from [`Event`](../../api/event.md); the most commonly used are `type` and `target`. All the properties in the table below are read-only, and assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`view`](recycler-view-item-event/view.md) <small>read-only</small> | The row being dragged or swiped |
| [`id`](recycler-view-item-event/id.md) <small>read-only</small> | The id of that item |

These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them one by one. See [Events with fields](../../api/event.md#events-with-fields).

## Which events are this class

| Object | Event |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | [`itemdragstart`](recycler-view/itemdragstart-event.md), [`itemdragend`](recycler-view/itemdragend-event.md), [`itemswipestart`](recycler-view/itemswipestart-event.md), [`itemswipeend`](recycler-view/itemswipeend-event.md) |

These four can't be canceled: `cancelable` is `false`, and `preventDefault()` has no effect.

The subclasses are used for `itemdragmove`, `itemswipemove`, `itemmove`, and `itemdismiss`; see their own class pages.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['i0', 'i1', 'i2', 'i3', 'i4'];
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 64 };
  e.view = cell;
});
list.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = String(e.id);
});
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragstart', (e) => {
  console.log('drag started', e.id, e instanceof RecyclerViewItemEvent);
});
list.addEventListener('itemdragend', (e) => {
  console.log('drag ended', e.id, list.items.indexOf(e.id ?? ''));
});
```

**Effect**: After the list is put in an activity, the user long-presses `i1`, drags it down past two items, and lets go. The console first prints `drag started i1 true` and finally `drag ended i1 3`: when released, the item has already moved to index 3.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `ItemTouchHelper.Callback.onSelectedChanged(viewHolder, ACTION_STATE_DRAG)` | `itemdragstart` event |
| `ItemTouchHelper.Callback.onSelectedChanged(viewHolder, ACTION_STATE_SWIPE)` | `itemswipestart` event |
| `ItemTouchHelper.Callback.clearView(recyclerView, viewHolder)` | `itemdragend` and `itemswipeend` events |
| `viewHolder.itemView` | `event.view` |

## See also

- [Drag to reorder and swipe to dismiss](../guides/list-drag-and-swipe.md)
- [`RecyclerViewItemOffsetEvent`](recycler-view-item-offset-event.md), [`RecyclerViewItemMoveEvent`](recycler-view-item-move-event.md), [`RecyclerViewItemDismissEvent`](recycler-view-item-dismiss-event.md): the subclasses
- [`RecyclerView`](recycler-view.md)
