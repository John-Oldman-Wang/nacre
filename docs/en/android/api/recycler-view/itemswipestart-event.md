---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onSelectedChanged"
---

# `RecyclerView`: `itemswipestart` event

The **`itemswipestart`** event is dispatched when the user starts swiping an item. It is the first event of a swipe.

## Syntax

```
list.addEventListener('itemswipestart', (event) => { })
```

## Event object

[`RecyclerViewItemEvent`](../recycler-view-item-event.md), which carries two read-only fields besides `type` and `target`:

**[`view`](../recycler-view-item-event/view.md)**

The row being swiped.

**[`id`](../recycler-view-item-event/id.md)**

The id of the item being swiped.

- It can't be canceled: `cancelable` is `false`.

## When it is dispatched

- When [`swipeDirections`](swipedirections.md) isn't an empty array and this item's kind can be swiped ([`swipeViewTypes`](swipeviewtypes.md)): when the user's finger swipes on the item in a direction that can be swiped ([`isItemViewSwipeEnabled`](isitemviewswipeenabled.md) is `true`), or when [`startSwipe()`](startswipe.md) was called on a handle and the finger starts moving.
- It is dispatched immediately.
- The events of a swipe are, in order: `itemswipestart`; during the swipe, one [`itemswipemove`](itemswipemove-event.md) per frame; one [`itemdismiss`](itemdismiss-event.md) when it is swiped out far enough; and finally [`itemswipeend`](itemswipeend-event.md). When it isn't swiped far enough and springs back, there is no `itemdismiss`.

## Examples

```js
const list = new RecyclerView();
list.swipeDirections = ['left'];
list.addEventListener('itemswipestart', (e) => {
  console.log('swipe started', e.id);
});
```

**Effect**: After the list is put in an activity, when an item is swiped to the left, the console prints `swipe started` and that item's id.

## Corresponding Android API

`ItemTouchHelper.Callback.onSelectedChanged(ViewHolder, int actionState)`, the call where `actionState` is `ACTION_STATE_SWIPE`.

## See also

- [`itemswipeend`](itemswipeend-event.md)
- [Drag to reorder and swipe to dismiss](../../guides/list-drag-and-swipe.md)
