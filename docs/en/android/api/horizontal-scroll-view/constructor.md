---
type: reference
native: "android.widget.HorizontalScrollView#HorizontalScrollView"
---

# `HorizontalScrollView()` constructor

The **`HorizontalScrollView()`** constructor creates a new [`HorizontalScrollView`](../horizontal-scroll-view.md).

## Syntax

```
new HorizontalScrollView()
```

### Parameters

None. Extra arguments are ignored.

### Return value

A free `HorizontalScrollView`:

- It doesn't belong to any activity, and [`activity`](../view/activity.md) is `null`.
- It has no content, and [`contentView`](contentview.md) is `null`.
- The scroll position [`scrollX`](../view/scrollx.md) is 0.
- It has no system theme styling: there are no scroll bars, and the properties have the defaults written on their own member pages.

It shows up once it is put in an activity's tree.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const strip = new HorizontalScrollView();
  const row = new LinearLayout();
  for (let i = 1; i <= 20; i++) {
    const tag = new TextView();
    tag.text = 'Tag ' + i;
    tag.textSize = 18;
    tag.paddingStart = 12;
    tag.paddingEnd = 12;
    row.addView(tag);
  }
  strip.contentView = row;
  e.activity.contentView = strip;
});
```

**Effect**: The activity shows a row of tags, and swiping left and right reveals all of them.

## Corresponding Android API

`new HorizontalScrollView(context)`. JS doesn't pass a `context`: the `HorizontalScrollView` is created with that activity only when it is put in an activity. It is created without the system theme styling.

## See also

- [`contentView`](contentview.md)
- [A view is created free](../native-classes.md#a-view-is-created-free)
