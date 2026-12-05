---
type: reference
native: "android.view.ViewGroup#getChildAt"
---

# `ViewGroup`: `children` property

The read-only **`children`** property is all the child views of the container, in layout order.

## Value

A frozen array whose elements are [`View`](../view.md)s. An empty array when there are no children.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`; the array is frozen, and changing its elements throws `TypeError` too.
- The order is the order [`addView()`](addview.md) produces. [`LinearLayout`](../linear-layout.md) places children one after another in this order; in a [`FrameLayout`](../frame-layout.md), later ones cover earlier ones.
- The tree is kept in JS, so it can be read even while the view is free.
- When the children haven't changed, each read gives the same array, so you can use `===` to tell whether it has changed. After a child is added, removed, or reordered, you read a new array; an array you got earlier doesn't change along with it.
- What you read are the very JS objects that were added.

There is no event that announces changes to it: children only change when JS calls `addView()`, [`removeView()`](removeview.md), or [`removeAllViews()`](removeallviews.md), or adds a child somewhere else.

## Examples

```js
const list = new LinearLayout();
list.orientation = 'vertical';
const first = new TextView();
const second = new TextView();
first.text = 'One';
second.text = 'Two';
list.addView(first);
list.addView(second);
const before = list.children;
list.addView(second, { index: 0 });
console.log(before.length, before === list.children, list.children[0] === second);
```

**Result**: The console prints `2 false true`: after the order changes you read a new array, and `second` is now first.

```js
const row = new LinearLayout();
row.addView(new View());
row.addView(new View());
for (const child of row.children) {
  child.paddingStart = 8;
}
console.log(row.children.length);
```

**Result**: The console prints `2`. Both children have a start padding of 8 dp.

## Corresponding Android API

`ViewGroup.getChildCount()` and `getChildAt(int)`, merged into one array: `getChildCount()` is written as `children.length`, `getChildAt(i)` as `children[i]`, and `indexOfChild(view)` as `children.indexOf(view)`.

## See also

- [`addView()`](addview.md), [`removeView()`](removeview.md), [`removeAllViews()`](removeallviews.md): change the children
- [`View`: `parent`](../view/parent.md): the other way around, read the parent from a child
- [Native classes](../native-classes.md#the-tree-is-kept-in-js): the tree is kept in JS
