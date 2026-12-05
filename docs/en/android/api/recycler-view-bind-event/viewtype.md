---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#getItemViewType"
---

# `RecyclerViewBindEvent`: `viewType` property

The **`viewType`** read-only property is the kind of the item to be shown.

## Value

A string.

- Read-only. Assigning to it throws `TypeError`.
- When the list dispatches `bindview`, it is the `viewType` written for this item in [`items`](../recycler-view/items.md), and `'default'` for an item written as just an id.
- Rows are created by kind and reused by kind, so [`view`](view.md) is always a row created in the `createview` for this kind.
- When created with [`new`](constructor.md) without giving it, it is `''`.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [{ id: 'g1', viewType: 'header' }, 'a', 'b'];
list.addEventListener('bindview', (e) => {
  if (!(e.view instanceof TextView)) return;
  e.view.text = e.viewType === 'header' ? 'Group ' + String(e.id) : 'Item ' + String(e.id);
});
```

**Effect**: When the rows created in `createview` are `TextView`s and the list is put in an activity, the first item shows "Group g1", and the next two show "Item a" and "Item b".

## Corresponding Android API

The return value of `Adapter.getItemViewType(int position)`, which here is a string, not an integer. Java's `onBindViewHolder()` doesn't give it directly; you take it from `holder.getItemViewType()`.

## See also

- [`RecyclerViewBindEvent`](../recycler-view-bind-event.md)
- [`RecyclerViewCreateEvent`: `viewType`](../recycler-view-create-event/viewtype.md)
