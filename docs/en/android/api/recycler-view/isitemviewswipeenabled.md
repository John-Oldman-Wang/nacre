---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#isItemViewSwipeEnabled"
---

# `RecyclerView`: `isItemViewSwipeEnabled` property

The **`isItemViewSwipeEnabled`** property says whether a horizontal swipe by a finger on an item starts swiping it.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`.
- `true`: when [`swipeDirections`](swipedirections.md) isn't an empty array, a finger swiping on an item (of a kind that is in [`swipeViewTypes`](swipeviewtypes.md)) in one of those directions starts the swipe.
- `false`: swiping directly with a finger doesn't move it. A swipe starts only when [`startSwipe()`](startswipe.md) is called in a handle's `touchstart`.

### Invalid values

No error. The value is converted by JS truthiness.

## Examples

```js
const list = new RecyclerView();
list.swipeDirections = ['left'];
list.isItemViewSwipeEnabled = false;
console.log(list.isItemViewSwipeEnabled);
```

**Result**: The console prints `false`. After the list is put in an activity, swiping a finger to the left on an item doesn't move it.

## Corresponding Android API

`ItemTouchHelper.Callback.isItemViewSwipeEnabled()`. Java has you subclass `Callback` and override it; in JS it is a state on the list.

## See also

- [`startSwipe()`](startswipe.md): start swiping from a handle
- [`swipeDirections`](swipedirections.md)
