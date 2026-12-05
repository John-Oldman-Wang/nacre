---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#setLayoutManager"
---

# `RecyclerView`: `layoutManager` property

The **`layoutManager`** property is the list's layout manager: whether the items are arranged in a column or a row, as a grid, or as a staggered grid.

## Value

One of these:

| Value | Effect |
| --- | --- |
| A [`LinearLayoutManager`](../linear-layout-manager.md) | One item after another in a column (vertical) or a row (horizontal) |
| A [`GridLayoutManager`](../grid-layout-manager.md) | A grid, with a given number of cells per row |
| A [`StaggeredGridLayoutManager`](../staggered-grid-layout-manager.md) | A staggered grid: divided into a number of columns, with each item put in the currently shortest column |
| `null` | Lays out nothing; the list is blank |

- Readable: yes. What you read back is the object you wrote.
- Writable: yes. It can be written while the view is free. `undefined` is the same as `null`.
- Default: `null`. With no layout manager, the items don't show.
- A layout manager can be used by only one list at a time: the layout values on it (which items are visible) refer to that list. Only after it is taken off (by writing another layout manager or `null` to the list) can it be given to another list.
- When you change the layout manager while the list is in an activity, the items are laid out again in the new way. When you change one of the layout manager's own properties (such as `orientation` or `spanCount`), the list is laid out again with the new value right away, without losing the scroll position.
- When the list is removed from the activity and put back, the scroll position is still where it was.

### Invalid values

- Not one of the three layout managers (for example a plain object): throws `TypeError`, `Failed to set the 'layoutManager' property on 'RecyclerView': the value is not a LinearLayoutManager, GridLayoutManager or StaggeredGridLayoutManager.`
- The layout manager is being used by another list: throws a `DOMException` named `InvalidStateError`, `Failed to set the 'layoutManager' property on 'RecyclerView': the layout manager is used by another RecyclerView`.

After a throw the value doesn't change.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new GridLayoutManager({ spanCount: 3 });
console.log(list.layoutManager instanceof LinearLayoutManager);
```

**Result**: The console prints `true`: `GridLayoutManager` is a subclass of `LinearLayoutManager`. After the list is put in an activity, the items are arranged in a three-column grid.

```js
const first = new RecyclerView();
const second = new RecyclerView();
const shared = new LinearLayoutManager();
first.layoutManager = shared;
try {
  second.layoutManager = shared;
} catch (err) {
  console.log(err instanceof DOMException, err.name);
}
first.layoutManager = null;
second.layoutManager = shared;
console.log(second.layoutManager === shared);
```

**Result**: The console first prints `true InvalidStateError` and then `true`. Only after the first list lets go can the second list use it.

## Corresponding Android API

`RecyclerView.setLayoutManager()` and `getLayoutManager()`. A Java layout manager needs a `Context` when created; in JS you create it with an options object and pass no `Context`.

## See also

- [`LinearLayoutManager`](../linear-layout-manager.md), [`GridLayoutManager`](../grid-layout-manager.md), [`StaggeredGridLayoutManager`](../staggered-grid-layout-manager.md)
- [Making a list](../../guides/lists.md#lay-out-as-a-grid)
