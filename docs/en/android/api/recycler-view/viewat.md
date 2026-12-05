---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#findViewHolderForAdapterPosition"
---

# `RecyclerView`: `viewAt()` method

The **`viewAt()`** method returns which row an item in [`items`](items.md) is currently shown in.

## Syntax

```
viewAt(position)
```

### Parameters

**`position`**

The index of that item in `items`, an integer. A fractional number is truncated toward zero.

### Return value

A view or `null`.

- If the item is laid out right now: the row that shows it, that is, a view written to `e.view` in some [`createview`](createview-event.md).
- If the item isn't laid out (it isn't on screen, or it is outside the range of `items`): `null`. A negative number is also `null`.
- For an item left empty because [`createview`](createview-event.md) gave no view: `null`.
- While the list is free: `null`.

### Exceptions

**`TypeError`**

- No argument was passed: `Failed to execute 'viewAt': 1 argument required, but only 0 present.`
- `position` isn't a finite number: for example `viewAt: expected a finite number, got "x"`.

## Description

The row returned changes with scrolling: after scrolling, the same `position` may be another row, or become `null`. Ask at the time you need it, and don't store it.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.addEventListener('layoutchange', () => {
  const first = list.viewAt(0);
  if (first instanceof TextView) console.log(first.text);
});
```

**Effect**: When the list is put in an activity and `createview` creates `TextView`s, after each layout the console prints the text on the row for item 0.

## Corresponding Android API

`RecyclerView.findViewHolderForAdapterPosition(int)` gets the `ViewHolder`, and then you take its `itemView`. In JS it returns the row view directly, and `null` when there is none.

## See also

- [`positionOf()`](positionof.md): the reverse, finding the item's position from a row
