---
type: reference
native: "android.view.ViewGroup#removeAllViews"
---

# `ViewGroup`: `removeAllViews()` method

The **`removeAllViews()`** method removes all the container's child views.

## Syntax

```
removeAllViews()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None. It doesn't throw even if the container is already empty.

## Description

It is the same as calling [`removeView()`](removeview.md) once for each child:

- Each child's [`parent`](../view/parent.md) is `null`, and the container's [`children`](children.md) is an empty array.
- When the container is in an activity, the removed children, along with their subtrees, are taken off the activity and become free again. State and listeners are kept, and they can be put into an activity again.
- It only removes the direct children: the children's own children aren't touched and stay under them.

## Examples

```js
const list = new LinearLayout();
list.orientation = 'vertical';
const group = new LinearLayout();
const item = new TextView();
group.addView(item);
list.addView(group);
list.addView(new TextView());
list.removeAllViews();
console.log(list.children.length, group.parent, item.parent === group);
```

**Result**: The console prints `0 null true`: `group` was removed, and `item` under it is still under it.

```js
/** @param {LinearLayout} list @param {string[]} names */
function render(list, names) {
  list.removeAllViews();
  for (const name of names) {
    const row = new TextView();
    row.text = name;
    list.addView(row);
  }
}
```

**Effect**: Each call to `render()` clears the list and rebuilds it from `names`. When there are many rows and they need to scroll, use [`RecyclerView`](../recycler-view.md), which only creates the rows that are visible and reuses them as it scrolls.

## Corresponding Android API

`ViewGroup.removeAllViews()`.

## See also

- [`removeView()`](removeview.md): remove one child view
- [`children`](children.md): all the child views
