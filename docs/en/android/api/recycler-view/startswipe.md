---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper#startSwipe"
---

# `RecyclerView`: `startSwipe()` method

The **`startSwipe()`** method starts a swipe from a row, without waiting for a finger to swipe some distance across the row. It is used to make a handle: a finger pressed at some spot on the row starts the swipe once it moves.

## Syntax

```
startSwipe(view)
```

### Parameters

**`view`**

The row to swipe: a row of this list currently shown on screen.

### Return value

None (`undefined`).

### Exceptions

Checked in this order: the parameters, whether the list is in an activity, whether it is a row of this list, and whether this item can be swiped.

**`TypeError`**

- No argument was passed: `Failed to execute 'startSwipe': 1 argument required, but only 0 present.`
- `view` isn't a view: `Failed to execute 'startSwipe' on 'RecyclerView': parameter 1 is not of type 'View'.`

**`DOMException`**

- `InvalidStateError`: when the list is free, `Failed to execute 'startSwipe': the view is not attached to an activity`.
- `NotFoundError`: `view` isn't a row of this list, `Failed to execute 'startSwipe' on 'RecyclerView': the view is not a cell of this list`.
- `InvalidStateError`: this item can't be swiped, that is, [`swipeDirections`](swipedirections.md) is an empty array or this item's kind isn't in [`swipeViewTypes`](swipeviewtypes.md), `Failed to execute 'startSwipe' on 'RecyclerView': swiping is not enabled for this item`.
- `NotFoundError`: `view` is a row of this list but isn't on screen right now, `Failed to execute 'startSwipe' on 'RecyclerView': the view is not shown in this list`.

## Description

- Call it in the handle's [`touchstart`](../view/touchstart-event.md) listener: the system requires that a finger be pressed on the list when it is called. After the call, once the finger moves in a direction that can be swiped, the item is swiped along, and events such as [`itemswipestart`](itemswipestart-event.md) are dispatched just as for a direct swipe, and if it is swiped out far enough it is removed.
- It is usually combined with writing `false` to [`isItemViewSwipeEnabled`](isitemviewswipeenabled.md): items can be swiped only from the handle.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.swipeDirections = ['left'];
list.isItemViewSwipeEnabled = false;

list.addEventListener('createview', (e) => {
  const row = new LinearLayout();
  row.orientation = 'horizontal';
  row.layout = { width: 'matchParent', height: 56 };
  const grip = new TextView();
  grip.text = '⋮';
  grip.layout = { width: 48, height: 'matchParent' };
  grip.addEventListener('touchstart', () => list.startSwipe(row));
  row.addView(grip);
  e.view = row;
});
```

**Effect**: After the list is put in an activity, a finger pressed on the `⋮` at the left of a row and swiping left makes that row be swiped away and removed; swiping elsewhere on the row doesn't move it.

## Corresponding Android API

`ItemTouchHelper.startSwipe(ViewHolder)`. What you pass is the row view itself, not a `ViewHolder`. When the item can't be swiped, Java only logs a message, and JS throws `InvalidStateError`.

## See also

- [`startDrag()`](startdrag.md): start dragging from a handle
- [`isItemViewSwipeEnabled`](isitemviewswipeenabled.md)
