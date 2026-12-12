---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#getItemDecorationAt"
---

# `RecyclerView`: `itemDecorations` property

The **`itemDecorations`** property holds all item decorations currently added to this list, in order.

## Value

A read-only frozen array `readonly RecyclerViewItemDecoration[]`, defaulting to `[]`.

- Readable: yes, even while the view is free.
- Writable: no. Modify it with [`addItemDecoration()`](additemdecoration.md) and [`removeItemDecoration()`](removeitemdecoration.md).
- Returns the same frozen array instance until a decoration is added or removed.

## Examples

```js
const list = new RecyclerView();
const decor = new RecyclerViewItemDecoration({ offsets: { bottom: 8 } });
list.addItemDecoration(decor);
console.log(list.itemDecorations.length);
```

**Result**: The console prints `1`.

## Corresponding Android API

`RecyclerView.getItemDecorationCount()` and `RecyclerView.getItemDecorationAt()`.

## See also

- [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md): item decoration class
- [`addItemDecoration()`](additemdecoration.md): add an item decoration
- [`removeItemDecoration()`](removeitemdecoration.md): remove an item decoration
