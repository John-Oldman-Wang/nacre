---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#clearView"
---

# `RecyclerView`: `itemswipeend` event

The **`itemswipeend`** event is dispatched when a swipe ends. It is the last event of a swipe.

## Syntax

```
list.addEventListener('itemswipeend', (event) => { })
```

## Event object

[`RecyclerViewItemEvent`](../recycler-view-item-event.md), which carries two read-only fields besides `type` and `target`:

**[`view`](../recycler-view-item-event/view.md)**

The row that was just swiped.

**[`id`](../recycler-view-item-event/id.md)**

The id of that item.

- It can't be canceled: `cancelable` is `false`.

## When it is dispatched

- For an item that was swiped away: after [`itemdismiss`](itemdismiss-event.md). By this time `items` no longer contains it (when `itemdismiss` wasn't canceled), and the row's translation has already been reset to `0`.
- For an item whose `itemdismiss` was canceled and that springs back: after the spring-back animation finishes.
- For an item that wasn't swiped far enough and springs back by itself: after it has sprung back.
- It is dispatched only once per swipe.
- It is dispatched immediately.

## Examples

```js
const list = new RecyclerView();
list.swipeDirections = ['left'];
list.addEventListener('itemswipeend', (e) => {
  console.log(String(e.id), list.items.includes(e.id ?? '') ? 'still there' : 'removed');
});
```

**Effect**: After the list is put in an activity, each time a swipe on an item finishes, the console prints its id and whether it is still in the list.

## Corresponding Android API

`ItemTouchHelper.Callback.clearView(RecyclerView, ViewHolder)`, the call for a swipe. For a row that was swiped away, Java also calls `clearView()` once more when it leaves the screen; in JS, one swipe dispatches `itemswipeend` only once.

## See also

- [`itemswipestart`](itemswipestart-event.md)
- [`itemdismiss`](itemdismiss-event.md)
