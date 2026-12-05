---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#setAdapter"
---

# `RecyclerView`: `items` property

The **`items`** property is the content of the list: a snapshot that lists the id of each item in order. When you write a new snapshot, the system compares it by id to work out the additions, removals, and moves, and updates the screen with animations.

## Value

An array. Each element is one of these two:

| Form | Meaning |
| --- | --- |
| An id: a string or an integer | One item, with the kind `'default'` |
| `{ id, viewType }` | One item, with the kind `viewType`. `viewType` is converted to a string with `String()`, and is `'default'` when not written |

- Readable: yes. What you read back is a frozen array. An element that was written as an id reads back unchanged; an element that was written as an object reads back as a frozen `{ id, viewType }`, which is a new object, not the one you wrote. One written as just `{ id }` reads back with `viewType` as `'default'`.
- Writable: yes. It can be written while the view is free. After writing, changing the original array doesn't change the property.
- Default: `[]`.
- If it hasn't been written again, each read returns the same array.
- Any iterable is accepted, such as a `Set`.
- An id is a string or an integer, and can be negative or 0. `'1'` and `1` are two different ids. An id can't repeat within one `items`.
- The new value can be read immediately after writing. When the list is in an activity, the system compares the new one with the old one by id:
  - An id that is in the new one but wasn't in the old one is an added item, and the system dispatches [`bindview`](bindview-event.md) for it.
  - An id that is not in the new one is a removed item.
  - An id in both whose position changed is a moved item. Its existing row moves to the new position and `bindview` is **not** dispatched again.
  - An id in both whose `viewType` changed is shown again by the system in a row of the new kind.
  - An id in both whose `viewType` didn't change is assumed by the system to have the same content. If the content changed, call [`rebindItems()`](rebinditems.md).
- The animations for additions, removals, and moves are decided by [`itemAnimator`](itemanimator.md).
- It can also be written inside a [`bindview`](bindview-event.md) listener. The system is in the middle of layout at that moment; it waits until this pass finishes and then updates by the new content, and reading `items` immediately gives the new value.
- When the user drags to reorder or swipes away an item, the runtime also writes `items`; see [Drag to reorder and swipe to dismiss](../../guides/list-drag-and-swipe.md).

### Invalid values

Throws `TypeError`, and `items` keeps its previous value:

- Not an iterable (a string, a number, `null`): for example `items: expected an array, got "abc"`.
- An element that is neither an id nor an object with an id (`null`, a fractional number, `NaN`, `Infinity`, a boolean, an object without `id`, an `id` that is `null` or fractional): for example `items: ids must be strings or integers, got 1.5`.
- A repeated id: for example `items: item id "x" appears more than once`.

## Examples

```js
const list = new RecyclerView();
list.items = ['a', 7, { id: 'b', viewType: 'header' }, { id: 'c' }];
const got = list.items;
console.log(got[0], got[1], JSON.stringify(got[2]), JSON.stringify(got[3]));
```

**Result**: The console prints `a 7 {"id":"b","viewType":"header"} {"id":"c","viewType":"default"}`.

```js
const list = new RecyclerView();
list.items = ['a', 'b', 'c'];
list.items = list.items.filter((x) => x !== 'b');
list.items = ['c', 'a'];
```

**Effect**: After the list is put in an activity, there are first the three items `a`, `b`, and `c`; `b` is removed and `c` moves up one row; finally `c` moves in front of `a`. Each step is animated, and the rows of `a` and `c` are not refilled.

```js
const list = new RecyclerView();
try {
  list.items = ['x', 'y', 'x'];
} catch (err) {
  console.log(String(err), list.items.length);
}
```

**Result**: The console prints `TypeError: items: item id "x" appears more than once 0`. After the failed write, `items` is still the original empty array.

## Corresponding Android API

`RecyclerView.setAdapter()` plus the Adapter's `getItemCount()` and `getItemViewType()`, and, after the data changes, `notifyItemInserted()`, `notifyItemRemoved()`, `notifyItemMoved()`, or `DiffUtil`. In JS there is no Adapter to write: the list needs only ids, and the runtime does the comparison by id, so you don't work out the additions and removals yourself and notify one by one. `viewType` is a string, not an integer.

## See also

- [`createview`](createview-event.md), [`bindview`](bindview-event.md): creating and filling rows
- [`rebindItems()`](rebinditems.md): the id is unchanged but the content changed
- [`itemAnimator`](itemanimator.md): the animations for additions, removals, and moves
- [Making a list](../../guides/lists.md)
