---
type: reference
---

# `RecyclerViewBindEvent`: `id` property

The **`id`** read-only property is the id of the item to be shown.

## Value

A string or an integer.

- Read-only. Assigning to it throws `TypeError`.
- When the list dispatches `bindview`, it is the same as the id written in [`items`](../recycler-view/items.md): if a string was written it is a string, and if an integer was written it is an integer. `'1'` and `1` are two different ids, and the type you read matches the one that was written.
- Use it to look up this item's content in the data the app stores itself. The id doesn't change with additions and removals, so it is more reliable than [`position`](position.md).
- When created with [`new`](constructor.md) without giving it, it is `null`. Whatever is given is kept, unchecked.

## Examples

```js
/** @type {Map<number, string>} */
const users = new Map([[101, 'Xiao Wang'], [102, 'Xiao Li']]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...users.keys()];
list.addEventListener('bindview', (e) => {
  if (typeof e.id !== 'number' || !(e.view instanceof TextView)) return;
  e.view.text = users.get(e.id) ?? '';
});
```

**Effect**: When the rows created in `createview` are `TextView`s and the list is put in an activity, the two rows show "Xiao Wang" and "Xiao Li" respectively. Integers were written in `items`, so `e.id` is also an integer and can be used directly to look up in the `Map`.

## Corresponding Android API

There is no direct counterpart. Java's `onBindViewHolder()` gives only `position`, and you use it to look up in your data; here the event carries the id written in `items` directly.

## See also

- [`RecyclerViewBindEvent`](../recycler-view-bind-event.md)
- [`items`](../recycler-view/items.md): how ids are written
