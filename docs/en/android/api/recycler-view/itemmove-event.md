---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onMove"
---

# `RecyclerView`: `itemmove` event

The **`itemmove`** event is dispatched when the item being dragged passes its neighbor and is about to swap places with it. If the listener doesn't cancel it, the runtime moves the item over in [`items`](items.md).

## Syntax

```
list.addEventListener('itemmove', (event) => { })
```

## Event object

[`RecyclerViewItemMoveEvent`](../recycler-view-item-move-event.md), which carries these read-only fields besides `type` and `target`:

**[`from`](../recycler-view-item-move-event/from.md)**

The index in `items` where the dragged item is now.

**[`to`](../recycler-view-item-move-event/to.md)**

The index it is to move to.

**[`view`](../recycler-view-item-event/view.md), [`id`](../recycler-view-item-event/id.md)**

The row being dragged and the id of that item.

- It can be canceled: `cancelable` is `true`.

## When it is dispatched

- When the fraction by which the dragged item has passed its neighbor exceeds [`moveThreshold`](movethreshold.md). When it is dragged past several items, it is dispatched once for each item passed.
- It is dispatched immediately. At the time of dispatch, `items` is still as it was before the move.
- After the listeners finish, what happens depends on what the listener did:

| Listener | Result |
| --- | --- |
| Did nothing | The runtime moves this item in `items` from `from` to `to`, the row moves along with it, and the neighboring item makes way |
| Called `preventDefault()` | No swap, and `items` is unchanged |
| Wrote `items` itself | What was written is used, and the runtime doesn't move anything |

- While the finger keeps dragging, `itemmove` comes again for each further item passed. If the listener wants to keep deciding `items` itself, it has to write it every time.
- The row being dragged is still the same row and moves to the new position, and [`bindview`](bindview-event.md) isn't dispatched again.

On a Pixel 6 (Android 17), dragging item 1 down two and a half rows: the first `itemmove` is from 1 to 2, and `items` is still in the original order at dispatch; after letting go, it stops at item 3, and the order of the other items is unchanged with none missing.

## Examples

```js
const list = new RecyclerView();
list.items = [{ id: 'pinned', viewType: 'header' }, 'a', 'b', 'c'];
list.dragDirections = ['up', 'down'];
list.dragViewTypes = ['default'];
list.addEventListener('itemmove', (e) => {
  if (e.to === 0) e.preventDefault();
});
```

**Effect**: After the list is put in an activity, `a`, `b`, and `c` can be dragged to swap places with each other, but can't be dragged in front of the pinned item; the pinned item itself can't be dragged.

```js
/** @type {string[]} */
const order = ['a', 'b', 'c', 'd'];
const list = new RecyclerView();
list.items = order;
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragend', () => {
  order.length = 0;
  for (const item of list.items) order.push(String(item));
  console.log(order.join(','));
});
```

**Effect**: After each drag, `order` is replaced by the list's new order, and the console prints it, for example `b,a,c,d`. Saving once in `itemdragend` is enough; there is no need to save on every `itemmove`.

## Corresponding Android API

`ItemTouchHelper.Callback.onMove(RecyclerView, ViewHolder source, ViewHolder target)`. In Java you move the data, call `notifyItemMoved()`, and return `true` here; in JS the runtime moves `items` for you, and the listener only writes code when it wants to block the move or take it over. Returning `false` corresponds to `preventDefault()`.

## See also

- [`itemdragend`](itemdragend-event.md): the drag ended
- [`moveThreshold`](movethreshold.md): how far it must be dragged before swapping places
- [`RecyclerViewItemMoveEvent`](../recycler-view-item-move-event.md)
