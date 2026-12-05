---
type: reference
native: "android.view.View#getParent"
---

# `View`: `parent` property

The read-only **`parent`** property is the view's parent view: which view it was added to. It is `null` when there is no parent.

## Value

A [`View`](../view.md), or `null`. The parent is one of these three:

- A [`ViewGroup`](../view-group.md): the view was added to it with [`addView()`](../view-group/addview.md).
- A [`ScrollView`](../scroll-view.md) or [`HorizontalScrollView`](../horizontal-scroll-view.md): the view is its `contentView`.
- A [`RecyclerView`](../recycler-view.md): the view is a cell the list is currently using.

Notes:

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- A newly created view is `null`.
- An activity's [`contentView`](../activity/contentview.md) is `null`: it sits directly on the activity and has no parent.
- The view tree is kept in JS, and free views have parent-child relationships among themselves too: it can be read while free.
- What you read is the very JS object that was added, and you can compare it with `===`. When the parent is an instance of a JS subclass (`class Row extends LinearLayout`), you read that subclass instance.
- After [`removeView()`](../view-group/removeview.md) or [`removeAllViews()`](../view-group/removeallviews.md), the removed views read `null`.

There is no event that announces changes to it: the tree only changes when JS calls methods such as `addView()` and `removeView()`. List cells are the exception: a cell the system drops has its `parent` become `null`; see [`RecyclerView`](../recycler-view.md).

## Examples

```js
const row = new LinearLayout();
const icon = new View();
row.addView(icon);
console.log(icon.parent === row);
row.removeView(icon);
console.log(icon.parent);
```

**Result**: The console prints `true` first and then `null`.

## Corresponding Android API

`View.getParent()`. Java returns a `ViewParent`, and the parent of an activity's content view is the system's own container; here it can only be a view in JS or `null`, and an activity's `contentView` reads `null`.

## See also

- [`ViewGroup`: `children`](../view-group/children.md): the other way around, read the children from the parent
- [Native classes](../native-classes.md#the-tree-is-kept-in-js): the tree is kept in JS
- [`activity`](activity.md): which activity the view is in
