---
type: reference
native: "android.widget.ScrollView#ScrollView"
---

# `ScrollView()` constructor

The **`ScrollView()`** constructor creates a new [`ScrollView`](../scroll-view.md).

## Syntax

```
new ScrollView()
```

### Parameters

None. Extra arguments are ignored.

### Return value

A free `ScrollView`:

- It doesn't belong to any activity, and [`activity`](../view/activity.md) is `null`.
- It has no content, and [`contentView`](contentview.md) is `null`.
- The scroll position [`scrollY`](../view/scrolly.md) is 0.
- It has no system theme styles: no scroll bar, and the properties have the defaults written on their member pages.

It is shown only after it is put in an activity's tree.

## Description

You can inherit from `ScrollView` in JS: `class MyScroll extends ScrollView {}`, and the object from `new MyScroll()` is both a `MyScroll` and a `ScrollView`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  for (let i = 1; i <= 50; i++) {
    const row = new TextView();
    row.text = 'Row ' + i;
    row.textSize = 20;
    column.addView(row);
  }
  scroller.contentView = column;
  e.activity.contentView = scroller;
});
```

**Effect**: The page shows 50 rows of text, and all of them can be seen by swiping up and down.

## Corresponding Android API

`new ScrollView(context)`. JS doesn't pass `context`: the `ScrollView` is built with that activity only when it is put in an activity. It is created without the system theme's styles.

## See also

- [`contentView`](contentview.md)
- [A view is created free](../native-classes.md#a-view-is-created-free)
