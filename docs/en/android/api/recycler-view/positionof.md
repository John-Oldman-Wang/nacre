---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#getChildAdapterPosition"
---

# `RecyclerView`: `positionOf()` method

The **`positionOf()`** method returns which item in [`items`](items.md) a row is currently showing.

## Syntax

```
positionOf(view)
```

### Parameters

**`view`**

A view, usually a row of this list.

### Return value

An integer or `null`.

- If it is a row of this list and is currently showing an item: the index of that item in `items`.
- If it isn't a row of this list, or the row isn't showing any item right now (it scrolled off screen and was put away by the system, waiting to be reused): `null`.
- While the list is free: `null`.

### Exceptions

**`TypeError`**

- No argument was passed: `Failed to execute 'positionOf': 1 argument required, but only 0 present.`
- `view` isn't a view: `Failed to execute 'positionOf' on 'RecyclerView': parameter 1 is not of type 'View'.`

## Description

The same row shows different items one after another, so to find out which item a row is showing, ask at the time you need it; don't record `position` in `bindview` for later. After items are added or removed, the item a row shows stays the same while its index changes: `positionOf()` returns the new index.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 48 };
  cell.addEventListener('click', () => {
    const at = list.positionOf(cell);
    if (at !== null) console.log('tapped item', at, list.items[at]);
  });
  e.view = cell;
});
```

**Effect**: After the list is put in an activity, tapping an item makes the console print which item it is now and its id, for example `tapped item 1 b`.

## Corresponding Android API

`RecyclerView.getChildAdapterPosition(View)`. When there is none, Java returns `RecyclerView.NO_POSITION` (-1), and in JS it is `null`.

## See also

- [`viewAt()`](viewat.md): the reverse, finding the row from an item's position
