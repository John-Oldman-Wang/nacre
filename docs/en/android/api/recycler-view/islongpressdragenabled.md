---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#isLongPressDragEnabled"
---

# `RecyclerView`: `isLongPressDragEnabled` property

The **`isLongPressDragEnabled`** property says whether a long press on an item starts dragging it.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`.
- `true`: when [`dragDirections`](dragdirections.md) isn't an empty array, a long press on an item (of a kind that is in [`dragViewTypes`](dragviewtypes.md)) starts the drag.
- `false`: a long press doesn't start a drag. A drag starts only when [`startDrag()`](startdrag.md) is called in a handle's `touchstart`. Use this when a row needs to respond to a long press for something else and also support drag to reorder.

### Invalid values

No error. The value is converted by JS truthiness: `0` gives `false`.

## Examples

```js
const list = new RecyclerView();
list.dragDirections = ['up', 'down'];
list.isLongPressDragEnabled = false;
list.addEventListener('createview', (e) => {
  const row = new LinearLayout();
  row.orientation = 'horizontal';
  row.layout = { width: 'matchParent', height: 56 };
  const handle = new TextView();
  handle.text = '≡';
  handle.layout = { width: 48, height: 'matchParent' };
  handle.addEventListener('touchstart', () => list.startDrag(row));
  row.addView(handle);
  e.view = row;
});
```

**Effect**: After the list is put in an activity, a long press on an item no longer starts a drag; once a finger pressed on the `≡` on the left moves, that item is dragged along.

## Corresponding Android API

`ItemTouchHelper.Callback.isLongPressDragEnabled()`. Java has you subclass `Callback` and override it; in JS it is a state on the list.

## See also

- [`startDrag()`](startdrag.md): start dragging from a handle
- [Drag to reorder and swipe to dismiss](../../guides/list-drag-and-swipe.md#drag-from-a-handle)
