---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#getMovementFlags"
---

# `RecyclerView`: `dragDirections` property

The **`dragDirections`** property lists the directions in which the items in the list can be dragged. When it isn't an empty array, the user can press and hold an item and drag it to another position, and after letting go it stays at the new position.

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
- Default: `[]`: items can't be dragged.
- For a vertical list write `['up', 'down']`, for a horizontal list write `['start', 'end']` or `['left', 'right']`, and for a grid write all four directions.
- Which kinds of items can be dragged is decided by [`dragViewTypes`](dragviewtypes.md).
- How a drag starts: when [`isLongPressDragEnabled`](islongpressdragenabled.md) is `true` (the default), a long press on an item starts it; you can also call [`startDrag()`](startdrag.md) on a drag handle.
- During a drag, [`itemdragstart`](itemdragstart-event.md), [`itemdragmove`](itemdragmove-event.md), [`itemmove`](itemmove-event.md), and [`itemdragend`](itemdragend-event.md) are dispatched. Each time the dragged item passes the item next to it, the runtime moves it over in [`items`](items.md).
- When it is dragged to the edge of the list, the list scrolls along by itself.

### Invalid values

- If one of the names isn't recognized: no exception is thrown, the console prints a warning listing all the available names, the whole array has no effect, and the property keeps its previous value. For example `[Nacre] dragDirections has no value "diagonal"; expected one of: up / down / left / right / start / end, ignored`.
- Not an iterable (for example just `'up'`, or `null`): throws `TypeError`, for example `dragDirections: expected an array, got "up"`.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragend', () => {
  console.log(list.items.join(','));
});
```

**Effect**: After the list is put in an activity, a long press on an item lets you drag it up and down. After letting go, the console prints the new order.

## Corresponding Android API

The drag half of the return value of `ItemTouchHelper.Callback.getMovementFlags()` (the `dragFlags` of `makeMovementFlags(dragFlags, swipeFlags)`), and `new ItemTouchHelper(callback).attachToRecyclerView(rv)`. `ItemTouchHelper.UP | ItemTouchHelper.DOWN` is written as `['up', 'down']`. There is no `Callback` to subclass and no separate `ItemTouchHelper` to create: the drag and swipe settings are states on the list, and when `dragDirections` and [`swipeDirections`](swipedirections.md) are both empty arrays, the list has no dragging or swiping.

## See also

- [Drag to reorder and swipe to dismiss](../../guides/list-drag-and-swipe.md)
- [`swipeDirections`](swipedirections.md): the directions an item can be swiped away in
- [Enums](../enums.md#choosing-several-at-once-an-array-of-strings): the rules for the array form
