---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onSwiped"
---

# `RecyclerView`: `itemdismiss` event

The **`itemdismiss`** event is dispatched when an item is swiped away: the user swiped it out far enough, or flung it out quickly. If the listener doesn't cancel it, the runtime removes the item from [`items`](items.md).

## Syntax

```
list.addEventListener('itemdismiss', (event) => { })
```

## Event object

[`RecyclerViewItemDismissEvent`](../recycler-view-item-dismiss-event.md), which carries these read-only fields besides `type` and `target`:

**[`direction`](../recycler-view-item-dismiss-event/direction.md)**

The direction it was swiped away in: one of `'up'`, `'down'`, `'left'`, `'right'`, `'start'`, `'end'`.

**[`view`](../recycler-view-item-event/view.md), [`id`](../recycler-view-item-event/id.md)**

The row that was swiped away and the id of that item.

- It can be canceled: `cancelable` is `true`.

## When it is dispatched

- When the fraction swiped out exceeds [`swipeThreshold`](swipethreshold.md) and the finger lets go, or when it is flung out quickly. It isn't dispatched when the swipe falls short and springs back.
- It is dispatched immediately. At the time of dispatch, the item is still in `items`.
- After the listeners finish, what happens depends on what the listener did:

| Listener | Result |
| --- | --- |
| Did nothing | The runtime removes the item from `items`, and the items below move up |
| Called `preventDefault()` | The item stays in `items`, and the row is translated from where it was swiped out back to its original position |
| Wrote `items` itself | What was written is used, and the runtime doesn't remove anything. If the `items` that was written still contains this item, it springs back to its original position |

- The duration of the spring-back animation follows `removeDuration` of [`itemAnimator`](itemanimator.md); when `itemAnimator` is `null`, it is 250 milliseconds.
- After that, [`itemswipeend`](itemswipeend-event.md) is dispatched. For an item that springs back, it is dispatched only after the animation finishes.
- This item's data should be deleted here from wherever the app stores it.

On a Pixel 6 (Android 17), swiping an item away to the left: `direction` is `'left'`, and the item is still in `items` at dispatch; after that it is removed from `items`, the items below move up, and the translation of the swiped-away row is reset to `0`. When canceled, it stays in `items` and the row is translated back to its original position.

## Examples

```js
/** @type {Map<string, string>} */
const notes = new Map([['n1', 'Buy groceries'], ['n2', 'Return books'], ['n3', 'Book tickets']]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...notes.keys()];
list.swipeDirections = ['left', 'right'];
list.addEventListener('itemdismiss', (e) => {
  if (e.direction === 'right') {
    e.preventDefault();
    console.log('archive', notes.get(String(e.id)));
    return;
  }
  notes.delete(String(e.id));
});
```

**Effect**: After the list is put in an activity, an item swiped away to the left is removed; an item swiped to the right springs back to its original position, and the console prints `archive` and its content.

## Corresponding Android API

`ItemTouchHelper.Callback.onSwiped(ViewHolder, int direction)`. In Java you delete the data and call `notifyItemRemoved()` here, and to keep the item you call `notifyItemChanged()` to bring it back; in JS the runtime deletes it for you, and to keep it you use `preventDefault()`. `direction` is an integer such as `ItemTouchHelper.LEFT`; here it is a string such as `'left'`.

## See also

- [`swipeDirections`](swipedirections.md): which directions it can be swiped away in
- [`itemswipeend`](itemswipeend-event.md)
- [`RecyclerViewItemDismissEvent`](../recycler-view-item-dismiss-event.md)
- [Drag to reorder and swipe to dismiss](../../guides/list-drag-and-swipe.md#swipe-to-remove)
