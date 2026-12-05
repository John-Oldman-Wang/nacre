---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#getMovementFlags"
---

# `RecyclerView`: `dragViewTypes` property

The **`dragViewTypes`** property lists which kinds of items can be dragged. The kind is the `viewType` of each item in [`items`](items.md).

## Value

An array of strings, or `null`.

- Readable: yes. What you read back is a frozen array.
- Writable: yes. It can be written while the view is free. Each element of the array is converted to a string with `String()`. `undefined` is the same as `null`.
- Default: `null`: items of every kind can be dragged.
- When an array is written, only items whose `viewType` is in the array can be dragged. An item written as just an id has the kind `'default'`.
- It only matters when [`dragDirections`](dragdirections.md) isn't an empty array.
- For a kind of item that isn't in the array, a long press doesn't start a drag, and calling [`startDrag()`](startdrag.md) on it throws `InvalidStateError`.

### Invalid values

Not an iterable and not `null` (for example just `'header'`): throws `TypeError`, for example `dragViewTypes: expected an array, got "header"`. The value doesn't change.

## Examples

```js
const list = new RecyclerView();
list.items = [{ id: 'h', viewType: 'header' }, 'a', 'b', 'c'];
list.dragDirections = ['up', 'down'];
list.dragViewTypes = ['default'];
console.log(list.dragViewTypes?.join(','));
```

**Result**: The console prints `default`. After the list is put in an activity, `a`, `b`, and `c` can be long-pressed and dragged, and the header `h` can't.

## Corresponding Android API

In `ItemTouchHelper.Callback.getMovementFlags()`, returning different `dragFlags` by `viewHolder.getItemViewType()`. In JS you list the kinds, and the runtime answers the system accordingly.

## See also

- [`swipeViewTypes`](swipeviewtypes.md): which kinds of items can be swiped away
- [`items`](items.md): where `viewType` is written
