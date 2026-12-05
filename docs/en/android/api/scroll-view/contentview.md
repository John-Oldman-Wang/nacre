---
type: reference
native: "android.widget.ScrollView#addView"
---

# `ScrollView`: `contentView` property

The **`contentView`** property is the one view that scrolls inside the `ScrollView`.

## Value

A view, or `null` (no content).

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `null`.
- Writing a view: it becomes the content of the `ScrollView`, and its [`parent`](../view/parent.md) becomes this `ScrollView`. If it was in another parent view, it is first moved out of there.
- The content that is replaced: its `parent` becomes `null`.
- Writing `null`: takes the content out.
- If the content has been `addView()`ed somewhere else: `contentView` becomes `null`.
- Writing the same view as the current one: nothing changes.

### Invalid values

- Not a view: throws `TypeError`: `Failed to set the 'contentView' property on 'ScrollView': the value is not of type 'View'.`
- This `ScrollView` itself, or one of its ancestors: throws `DOMException` with `name` `HierarchyRequestError`: `Failed to set the 'contentView' property on 'ScrollView': the new content is this view or one of its ancestors`

After a throw the content doesn't change.

## Examples

```js
const scroller = new ScrollView();
const first = new LinearLayout();
const second = new LinearLayout();

scroller.contentView = first;
console.log(first.parent === scroller);

scroller.contentView = second;
console.log(first.parent === null, scroller.contentView === second);
```

**Result**: The console prints `true`, then `true true`.

## Corresponding Android API

Java uses `addView(child)` to put in the content, `removeAllViews()` to take it out, and `getChildAt(0)` to read it. JS combines them into one readable and writable property. In Java, adding a second child throws an exception; in JS, writing new content replaces the old one.

## See also

- [`ScrollView`](../scroll-view.md)
- [`HorizontalScrollView.contentView`](../horizontal-scroll-view/contentview.md)
- [`Activity.contentView`](../activity/contentview.md): the content of an activity, written the same way
