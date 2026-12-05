---
type: reference
native: androidx.recyclerview.widget.ItemTouchHelper.Callback
status: partial
---

# `RecyclerViewItemDismissEvent`

**`RecyclerViewItemDismissEvent`** represents the user swiping an item away, so that it should be removed. The [`itemdismiss`](recycler-view/itemdismiss-event.md) event on a list is this class. [`direction`](recycler-view-item-dismiss-event/direction.md) is the direction it was swiped away in.

At the moment it is dispatched, the item is still in the list's [`items`](recycler-view/items.md). After the listeners finish, the runtime decides by these rules whether to remove it:

- `preventDefault()` was not called and `items` was not written: the runtime removes the item from `items`, and the items below move up.
- `preventDefault()` was called: not removed, and the row is translated from where it was swiped back to its original position.
- `items` was written by you: what you wrote is used. If the `items` you wrote still contains this item, the row likewise springs back to its original position.

[`itemswipeend`](recycler-view/itemswipeend-event.md) is dispatched only after the spring-back animation finishes.

**Inheritance**: [`Event`](../../api/event.md) → [`RecyclerViewItemEvent`](recycler-view-item-event.md) → `RecyclerViewItemDismissEvent`

## Constructor

[`RecyclerViewItemDismissEvent()`](recycler-view-item-dismiss-event/constructor.md)

Creates a `RecyclerViewItemDismissEvent`. The list creates it itself when it dispatches `itemdismiss`; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](../../api/event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits properties from [`Event`](../../api/event.md); the most commonly used are `type` and `target`. All the properties in the table below are read-only, and assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`direction`](recycler-view-item-dismiss-event/direction.md) <small>read-only</small> | The direction it was swiped away in |
| [`view`](recycler-view-item-event/view.md) <small>read-only</small> | The row that was swiped away. Inherited from `RecyclerViewItemEvent` |
| [`id`](recycler-view-item-event/id.md) <small>read-only</small> | The id of the item that was swiped away. Inherited from `RecyclerViewItemEvent` |

These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them one by one. See [Events with fields](../../api/event.md#events-with-fields).

## Which events are this class

| Object | Event |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | [`itemdismiss`](recycler-view/itemdismiss-event.md) |

It can be canceled: for the `itemdismiss` dispatched by the list, `cancelable` is `true`, and `preventDefault()` makes the item stay and spring back to its original position.

## Examples

```js
/** @type {Map<string, string>} */
const mails = new Map([['m1', 'Meeting notes'], ['m2', 'Invoice'], ['m3', 'Weekly report']]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...mails.keys()];
list.swipeDirections = ['left'];
list.addEventListener('itemdismiss', (e) => {
  mails.delete(String(e.id));
  console.log('removed', e.id, 'toward', e.direction);
});
```

**Effect**: After the rows are created in `createview` and the list is put in an activity, swiping the "Invoice" item to the left makes the console print `removed m2 toward left`; the runtime removes `m2` from `items`, and the items below move up.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `ItemTouchHelper.Callback.onSwiped(viewHolder, direction)` | `itemdismiss` event |
| The `direction` parameter (an integer) | `event.direction` (a string) |
| Deleting the data and calling `notifyItemRemoved()` in `onSwiped()` | Not needed: the runtime changes `items` |
| Not deleting, and calling `notifyItemChanged()` to bring it back | `event.preventDefault()` |

## See also

- [`itemdismiss`](recycler-view/itemdismiss-event.md): when it is dispatched
- [`RecyclerViewItemEvent`](recycler-view-item-event.md): the parent class
- [Drag to reorder and swipe to dismiss](../guides/list-drag-and-swipe.md)
