---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#clearView"
---

# `RecyclerView`: `itemdragend` event

The **`itemdragend`** event is dispatched when a drag ends: the user let go, and the row landed at its new position. It is the last event of a drag.

## Syntax

```
list.addEventListener('itemdragend', (event) => { })
```

## Event object

[`RecyclerViewItemEvent`](../recycler-view-item-event.md), which carries two read-only fields besides `type` and `target`:

**[`view`](../recycler-view-item-event/view.md)**

The row that was just dragged.

**[`id`](../recycler-view-item-event/id.md)**

The id of that item.

- It can't be canceled: `cancelable` is `false`.

## When it is dispatched

- When the animation of the row settling into place after the finger lets go has finished. It is dispatched only once per drag, and no [`itemdragmove`](itemdragmove-event.md) follows it.
- It is dispatched immediately.
- By this time [`items`](items.md) is already in the order after the drag, the row's translation has already been reset to `0`, and [`positionOf()`](positionof.md) reads its new position.
- If the item was dragged but didn't pass any other item, it is still dispatched, and `items` is unchanged.

Saving the new order (writing it to local storage, sending it to a server) goes here, done once per drag.

## Examples

```js
const list = new RecyclerView();
list.items = ['a', 'b', 'c'];
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragend', (e) => {
  const at = e.view === null ? null : list.positionOf(e.view);
  console.log(String(e.id), 'is now item', at);
});
```

**Effect**: After the list is put in an activity, dragging `a` to the end and letting go makes the console print `a is now item 2`.

## Corresponding Android API

`ItemTouchHelper.Callback.clearView(RecyclerView, ViewHolder)`, the call for a drag. In Java this is where you restore the row's look; in JS the runtime has already restored the row.

## See also

- [`itemdragstart`](itemdragstart-event.md)
- [`itemmove`](itemmove-event.md)
- [Drag to reorder and swipe to dismiss](../../guides/list-drag-and-swipe.md#save-the-new-order)
