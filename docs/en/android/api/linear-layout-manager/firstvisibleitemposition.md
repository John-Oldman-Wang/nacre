---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#findFirstVisibleItemPosition"
---

# `LinearLayoutManager`: `firstVisibleItemPosition` property

The **`firstVisibleItemPosition`** read-only property is the index in [`items`](../recycler-view/items.md) of the first item that is at least partly visible, on the list that uses this layout manager.

## Value

An integer, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is a layout value: when this layout manager isn't used by a list, or the list using it isn't in an activity, it is `null`.
- When the list is in an activity but no item has been laid out (for example `items` is empty), it is `null`.
- Each read asks the system for the current value. After the list scrolls or the layout changes, reading again gives the new value.
- An item that is only partly visible counts too. To count only items that are fully visible, read [`firstCompletelyVisibleItemPosition`](firstcompletelyvisibleitemposition.md).
- When laid out horizontally, the first item means the one nearest the start side: for a horizontal list with each row as wide as the list, after scrolling horizontally by one screen it is `1`.
- On a Pixel 6 (Android 17), for a list of 100 rows 64 dp tall, it is `0` when the list has just been put in an activity, and `5` after `scrollBy(0, 320)`.

There is no separate event for it changing. When the list scrolls, or the visible range changes after a layout, the list dispatches [`scroll`](../recycler-view/scroll-event.md); read it there.

## Examples

```js
const lm = new LinearLayoutManager();
const list = new RecyclerView();
list.layoutManager = lm;
list.addEventListener('scroll', () => {
  console.log(lm.firstVisibleItemPosition);
});
console.log(lm.firstVisibleItemPosition);
```

**Effect**: The console first prints `null`: `list` isn't yet in an activity. After `list` is put in an activity and has items, each scroll prints the index of the first item that is at least partly visible.

## Corresponding Android API

`LinearLayoutManager.findFirstVisibleItemPosition()`. The Java method becomes a read-only property; when there is no such item Java returns `RecyclerView.NO_POSITION` (-1), and in JS it is `null`.

## See also

- [`lastVisibleItemPosition`](lastvisibleitemposition.md), [`firstCompletelyVisibleItemPosition`](firstcompletelyvisibleitemposition.md), [`lastCompletelyVisibleItemPosition`](lastcompletelyvisibleitemposition.md): the other three layout values
- [`viewAt()`](../recycler-view/viewat.md): get the row of a given item
- [Making a list](../../guides/lists.md)
