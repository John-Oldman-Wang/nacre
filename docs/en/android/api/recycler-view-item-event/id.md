---
type: reference
---

# `RecyclerViewItemEvent`: `id` property

The **`id`** read-only property is the id of the item being dragged or swiped.

## Value

A string, an integer, or `null`.

- Read-only. Assigning to it throws `TypeError`.
- When the list dispatches a drag or swipe event, it is the id of that item in [`items`](../recycler-view/items.md), with the same type as was written.
- For all the events of one drag, `id` is the same: swapping places during the drag doesn't change `id`.
- It is `null` when the row wasn't showing any item at the time the drag or swipe started.
- When created with [`new`](constructor.md) without giving it, it is `null`. Whatever is given is kept, unchecked.

## Examples

```js
/** @type {Map<string, string>} */
const names = new Map([['a', 'Morning meeting'], ['b', 'Weekly report'], ['c', 'Retrospective']]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...names.keys()];
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragend', (e) => {
  console.log('moved', names.get(String(e.id)), 'order is now', list.items.join(','));
});
```

**Effect**: After the rows are created in `createview` and the list is put in an activity, when the user drags "Morning meeting" to the end and lets go, the console prints `moved Morning meeting order is now b,c,a`.

## Corresponding Android API

There is no direct counterpart. Java's callbacks give only a `ViewHolder`, and you look up the data from its position yourself; here the event carries the id written in `items` directly.

## See also

- [`RecyclerViewItemEvent`](../recycler-view-item-event.md)
- [`items`](../recycler-view/items.md)
