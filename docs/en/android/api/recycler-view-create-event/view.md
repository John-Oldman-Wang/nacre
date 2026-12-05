---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#onCreateViewHolder"
---

# `RecyclerViewCreateEvent`: `view` property

The **`view`** property is the new row. The `createview` listener writes the view it created here, and the list takes it as a row.

## Value

A view, or `null`.

- Readable: yes.
- Writable: yes. This is the only writable field in the list's events. Writing `undefined` is the same as writing `null`.
- When the list dispatches `createview`, it starts as `null`.
- When the listeners finish, if it is a view: that view becomes a row of the list, its [`parent`](../view/parent.md) is the list, and then [`bindview`](../recycler-view/bindview-event.md) is dispatched for it.
- When the listeners finish, if it is still `null`, or the view that was written was then put somewhere else: the console prints a warning and the item is empty; see [`createview`](../recycler-view/createview-event.md).
- When several listeners all wrote it, the last one written is used.
- When created with [`new`](constructor.md) without giving it, it is `null`.

### Invalid values

- Not a view: throws `TypeError`, `Failed to set the 'view' property on 'RecyclerViewCreateEvent': the value is not of type 'View'.`
- A view that already has a parent view, or is some activity's `contentView`: throws a `DOMException` named `HierarchyRequestError`, `Failed to set the 'view' property on 'RecyclerViewCreateEvent': the view already has a parent`. A row the list already has also has a parent view, and throws the same way.

After a throw the value doesn't change.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.textSize = 16;
  cell.layout = { width: 'matchParent', height: 56 };
  e.view = cell;
});
```

**Effect**: After the list is put in an activity, each time the list needs a new row, it creates a `TextView` that is 56 dp tall and fills the list's width.

```js
const box = new LinearLayout();
const inside = new TextView();
box.addView(inside);
const event = new RecyclerViewCreateEvent('createview');
try {
  event.view = inside;
} catch (err) {
  console.log(err instanceof DOMException, err.name, event.view);
}
```

**Result**: The console prints `true HierarchyRequestError null`. `inside` is already in `box`, so it can't be a row.

## Corresponding Android API

The return value of `Adapter.onCreateViewHolder()`. Java returns a `ViewHolder` wrapping a view; here you write the view directly to `view`.

## See also

- [`RecyclerViewCreateEvent`](../recycler-view-create-event.md)
- [`createview`](../recycler-view/createview-event.md): what happens when no view is given
- [`layout`](../view/layout.md): the row's width, height, and margins are written here
