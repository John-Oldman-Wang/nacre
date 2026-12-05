---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper#startDrag"
---

# `RecyclerView`: `startDrag()` method

The **`startDrag()`** method starts a drag to reorder from a row, without waiting for a long press. It is used to make a drag handle: a small icon on the row, where a finger pressed on it starts the drag once it moves.

## Syntax

```
startDrag(view)
```

### Parameters

**`view`**

The row to drag: a row of this list currently shown on screen, that is, a view written to `e.view` in some [`createview`](createview-event.md).

### Return value

None (`undefined`).

### Exceptions

Checked in this order: the parameters, whether the list is in an activity, whether it is a row of this list, and whether this item can be dragged.

**`TypeError`**

- No argument was passed: `Failed to execute 'startDrag': 1 argument required, but only 0 present.`
- `view` isn't a view: `Failed to execute 'startDrag' on 'RecyclerView': parameter 1 is not of type 'View'.`

**`DOMException`**

- `InvalidStateError`: when the list is free, `Failed to execute 'startDrag': the view is not attached to an activity`.
- `NotFoundError`: `view` isn't a row of this list, `Failed to execute 'startDrag' on 'RecyclerView': the view is not a cell of this list`.
- `InvalidStateError`: this item can't be dragged, that is, [`dragDirections`](dragdirections.md) is an empty array or this item's kind isn't in [`dragViewTypes`](dragviewtypes.md), `Failed to execute 'startDrag' on 'RecyclerView': dragging is not enabled for this item`.
- `NotFoundError`: `view` is a row of this list but isn't on screen right now, `Failed to execute 'startDrag' on 'RecyclerView': the view is not shown in this list`.

## Description

- Call it in the handle's [`touchstart`](../view/touchstart-event.md) listener: the system requires that a finger be pressed on the list when it is called. After the call, once the finger moves, the item is dragged along, and events such as [`itemdragstart`](itemdragstart-event.md) are dispatched just as for a drag started by a long press.
- It is usually combined with writing `false` to [`isLongPressDragEnabled`](islongpressdragenabled.md): items can be dragged only from the handle, and a long press on the row doesn't drag.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c', 'd'];
list.dragDirections = ['up', 'down'];
list.isLongPressDragEnabled = false;

list.addEventListener('createview', (e) => {
  const row = new LinearLayout();
  row.orientation = 'horizontal';
  row.layout = { width: 'matchParent', height: 56 };
  const title = new TextView();
  title.layout = { width: 0, height: 'matchParent', weight: 1 };
  const handle = new TextView();
  handle.text = '≡';
  handle.layout = { width: 48, height: 'matchParent' };
  handle.addEventListener('touchstart', () => list.startDrag(row));
  row.addView(title);
  row.addView(handle);
  e.view = row;
});
```

**Effect**: After the list is put in an activity, each row has a `≡` on the right. Pressing a finger on the `≡` and moving up or down drags that row along, and swaps places with other rows as it passes them. A long press elsewhere on the row doesn't drag.

## Corresponding Android API

`ItemTouchHelper.startDrag(ViewHolder)`. What you pass is the row view itself, not a `ViewHolder`; you don't hold an `ItemTouchHelper` yourself. When the item can't be dragged, Java only logs a message, and JS throws `InvalidStateError`.

## See also

- [`startSwipe()`](startswipe.md): start swiping from a handle
- [`isLongPressDragEnabled`](islongpressdragenabled.md)
- [Drag to reorder and swipe to dismiss](../../guides/list-drag-and-swipe.md#drag-from-a-handle)
