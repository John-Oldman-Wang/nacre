---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#getMovementFlags"
---

# `RecyclerView`: `swipeDirections` property

The **`swipeDirections`** property lists the directions in which the items in the list can be swiped away. When it isn't an empty array, if the user presses an item and swipes it out in one of these directions, the item is removed from the list.

## Value

An array of strings, each element one of these names:

| Name | Direction |
| --- | --- |
| `'up'` | Up |
| `'down'` | Down |
| `'left'` | Left |
| `'right'` | Right |
| `'start'` | Toward the start side. In languages written left to right, this is left |
| `'end'` | Toward the end side. In languages written left to right, this is right |

- Readable: yes. What you read back is a frozen copy of the array you wrote.
- Writable: yes. It can be written while the view is free. After writing, changing the original array doesn't change the property.
- Default: `[]`: items can't be swiped away.
- For a vertical list write `['left']`, `['right']`, or both.
- Which kinds of items can be swiped is decided by [`swipeViewTypes`](swipeviewtypes.md).
- How a swipe starts: when [`isItemViewSwipeEnabled`](isitemviewswipeenabled.md) is `true` (the default), a finger swiping on an item starts it; you can also call [`startSwipe()`](startswipe.md) on a drag handle.
- During a swipe, [`itemswipestart`](itemswipestart-event.md) and [`itemswipemove`](itemswipemove-event.md) are dispatched, [`itemdismiss`](itemdismiss-event.md) is dispatched when it is swiped out, and finally [`itemswipeend`](itemswipeend-event.md) is dispatched. When `itemdismiss` isn't canceled, the runtime removes the item from [`items`](items.md), and the items below move up.
- Tried with a finger on a Pixel 6 (Android 17): swiping slowly to the halfway point and letting go makes the item spring back, and `itemdismiss` isn't dispatched; a quick flick swipes the item away. Swiping left or right, the direction `itemdismiss` reports is correct.

### Invalid values

- If one of the names isn't recognized: no exception is thrown, the console prints a warning listing all the available names, the whole array has no effect, and the property keeps its previous value. For example `[Nacre] swipeDirections has no value "away"; expected one of: up / down / left / right / start / end, ignored`.
- Not an iterable (for example just `'left'`, or `null`): throws `TypeError`, for example `swipeDirections: expected an array, got "left"`.

## Examples

```js
/** @type {Map<string, string>} */
const mails = new Map([['m1', 'Meeting notes'], ['m2', 'Weekly report'], ['m3', 'Invoice']]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...mails.keys()];
list.swipeDirections = ['left', 'right'];
list.addEventListener('itemdismiss', (e) => {
  mails.delete(String(e.id));
});
```

**Effect**: After the list is put in an activity, an item swiped out to the left or right disappears and the items below move up; the data in `mails` is deleted at the same time.

## Corresponding Android API

The swipe half of the return value of `ItemTouchHelper.Callback.getMovementFlags()` (the `swipeFlags` of `makeMovementFlags(dragFlags, swipeFlags)`). In Java you delete the data and call `notifyItemRemoved()` yourself in `onSwiped()`; in JS the runtime removes the item from `items` directly.

## See also

- [Drag to reorder and swipe to dismiss](../../guides/list-drag-and-swipe.md)
- [`dragDirections`](dragdirections.md): the directions an item can be dragged in
- [`itemdismiss`](itemdismiss-event.md): an item was swiped away
