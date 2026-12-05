---
type: reference
native: "android.widget.ScrollView#scrollToDescendant"
---

# `ScrollView`: `scrollToDescendant()` method

The **`scrollToDescendant()`** method scrolls the `ScrollView` until a view inside the content comes into view.

## Syntax

```
scrollToDescendant(child)
```

### Parameters

**`child`**

The view to bring into view. It must be in the content of this `ScrollView`: the content itself, or a descendant view of the content.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- No argument is passed: `Failed to execute 'scrollToDescendant': 1 argument required, but only 0 present.`
- `child` is not a view: `Failed to execute 'scrollToDescendant' on 'ScrollView': parameter 1 is not of type 'View'.`

**`DOMException`**

`name` is `NotFoundError`: `child` is not in the content of this `ScrollView`, or is this `ScrollView` itself. `Failed to execute 'scrollToDescendant' on 'ScrollView': the view is not a descendant of this view`

## Description

- When the `ScrollView` is in an activity: it starts scrolling immediately, until `child` is in view.
- When the view is free it doesn't throw and `scrollY` doesn't change; the call is remembered, and the scroll happens after the `ScrollView` has been put in an activity and laid out.
- If [`scrollY`](../view/scrolly.md) is written after the call is remembered and before it has scrolled, the remembered call is canceled and the written `scrollY` wins.
- If `child` is moved out of the content after the call is remembered, no scrolling happens when it is put in an activity.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  /** @type {TextView | null} */
  let target = null;
  for (let i = 1; i <= 60; i++) {
    const row = new TextView();
    row.text = 'Row ' + i;
    row.textSize = 20;
    column.addView(row);
    if (i === 45) target = row;
  }
  scroller.contentView = column;
  if (target !== null) scroller.scrollToDescendant(target);
  e.activity.contentView = scroller;
});
```

**Effect**: After the activity appears and is laid out, the `ScrollView` scrolls to the position where row 45 comes into view.

## Corresponding Android API

`ScrollView.scrollToDescendant(View)`. Java has no such step while the view is free; in JS, calling it while free remembers the call, and the scroll happens after the view has been put in an activity and laid out.

## See also

- [`smoothScrollTo()`](smoothscrollto.md): scroll to a specific position
- [`scrollY`](../view/scrolly.md)
