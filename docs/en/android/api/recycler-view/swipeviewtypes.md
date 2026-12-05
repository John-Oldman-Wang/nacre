---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#getMovementFlags"
---

# `RecyclerView`: `swipeViewTypes` property

The **`swipeViewTypes`** property lists which kinds of items can be swiped away. The kind is the `viewType` of each item in [`items`](items.md).

## Value

An array of strings, or `null`.

- Readable: yes. What you read back is a frozen array.
- Writable: yes. It can be written while the view is free. Each element of the array is converted to a string with `String()`. `undefined` is the same as `null`.
- Default: `null`: items of every kind can be swiped.
- When an array is written, only items whose `viewType` is in the array can be swiped. An item written as just an id has the kind `'default'`.
- It only matters when [`swipeDirections`](swipedirections.md) isn't an empty array.
- For a kind of item that isn't in the array, a finger swipe doesn't move it, and calling [`startSwipe()`](startswipe.md) on it throws `InvalidStateError`.

### Invalid values

Not an iterable and not `null` (for example just `'mail'`): throws `TypeError`, for example `swipeViewTypes: expected an array, got "mail"`. The value doesn't change.

## Examples

```js
const list = new RecyclerView();
list.items = [{ id: 'notice', viewType: 'pinned' }, 'm1', 'm2'];
list.swipeDirections = ['left'];
list.swipeViewTypes = ['default'];
```

**Effect**: After the list is put in an activity, `m1` and `m2` can be swiped away to the left, and the pinned `notice` can't be swiped.

## Corresponding Android API

In `ItemTouchHelper.Callback.getMovementFlags()`, returning different `swipeFlags` by `viewHolder.getItemViewType()`. In JS you list the kinds, and the runtime answers the system accordingly.

## See also

- [`dragViewTypes`](dragviewtypes.md): which kinds of items can be dragged
- [`items`](items.md): where `viewType` is written
