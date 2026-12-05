---
type: reference
native: "android.widget.LinearLayout#LinearLayout(Context)"
---

# `LinearLayout()` constructor

The **`LinearLayout()`** constructor creates a new [`LinearLayout`](../linear-layout.md): a container that lays its children out in a single row or column.

## Syntax

```
new LinearLayout()
```

### Parameters

None. Parameters you pass are ignored.

### Return value

A new `LinearLayout`, which is free: it doesn't belong to any activity and has no children.

- [`orientation`](orientation.md) is `'horizontal'`: laid out as a row.
- [`gravity`](gravity.md) is `['start', 'top']`: the children as a whole stick to the start side and the top.
- It has no background and is transparent.
- How it is placed in its parent depends on its own [`layout`](../view/layout.md).

### Exceptions

Calling `LinearLayout()` without `new` throws `TypeError`.

## Examples

```js
const column = new LinearLayout();
column.orientation = 'vertical';
column.paddingTop = 16;
column.paddingStart = 16;
column.paddingEnd = 16;
const title = new TextView();
const body = new TextView();
title.text = 'Title';
body.text = 'Body';
column.addView(title);
column.addView(body);
console.log(column.activity, column.children.length);
```

**Result**: The console prints `null 2`. After `column` is put into an activity, "Title" is on top and "Body" below it, with 16 dp around it (the bottom edge isn't written, so it is 0).

```js
class Row extends LinearLayout {
  /** @param {string} label */
  constructor(label) {
    super();
    const text = new TextView();
    text.text = label;
    this.addView(text);
  }
}
const row = new Row('Settings');
console.log(row instanceof LinearLayout, row.children.length);
```

**Result**: The console prints `true 1`. A JS class can extend `LinearLayout` to wrap a group of views into a class of your own.

## Corresponding Android API

`LinearLayout(Context)`. In Java, creating a view requires passing an activity; here `new` takes no parameters, and the view belongs to whichever activity's tree you put it in; see [Native classes](../native-classes.md#a-view-is-created-free).

## See also

- [`LinearLayout`](../linear-layout.md): all members
- [`ViewGroup`: `addView()`](../view-group/addview.md): add a child view
- [Laying out with layout containers](../../guides/layouts.md)
