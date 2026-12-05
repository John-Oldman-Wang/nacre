---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#RecyclerView(Context)"
---

# `RecyclerView()` constructor

The **`RecyclerView()`** constructor creates a free [`RecyclerView`](../recycler-view.md): it has no items, no layout manager, and doesn't yet belong to any activity.

## Syntax

```
new RecyclerView()
```

### Parameters

None. Extra arguments are ignored.

### Return value

A new `RecyclerView`. Each of its properties is at its default: `items` is `[]`, `layoutManager` is `null`, and `activity` and `parent` are `null`.

### Exceptions

None.

## Description

The list that is created is [free](../native-classes.md#a-view-is-created-free): you can write `items` and `layoutManager`, and add `createview` and `bindview` listeners; it is shown on screen only after it is put in an activity, and only then does the system start dispatching `createview` and `bindview`.

When `layoutManager` is `null`, the list lays out nothing. You must give it a layout manager at least before the items will show.

## Examples

```js
const list = new RecyclerView();
console.log(list.activity, list.items.length, list.layoutManager);
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b'];
```

**Result**: The console prints `null 0 null`. After that a layout manager and two items are given, and after it is put in an activity, two items are shown.

## Corresponding Android API

`new RecyclerView(context)`. No `Context` is passed in JS: whichever activity the list is put in, the native list is created on that activity. There is no Adapter to set: the content is written on [`items`](items.md), and rows are created in [`createview`](createview-event.md).

## See also

- [`items`](items.md): the content of the list
- [`layoutManager`](layoutmanager.md): how the items are arranged
- [Native classes](../native-classes.md#a-view-is-created-free): free and attached
