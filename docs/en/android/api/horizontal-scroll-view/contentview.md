---
type: reference
native: "android.widget.HorizontalScrollView#addView"
---

# `HorizontalScrollView`: `contentView` property

The **`contentView`** property is the one view that scrolls inside the `HorizontalScrollView`.

## Value

A view, or `null` (no content).

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `null`.
- Writing a view: it becomes the content of the `HorizontalScrollView`, and its [`parent`](../view/parent.md) becomes this `HorizontalScrollView`. If it was in another parent, it is first moved out of there.
- The old content is replaced, and its `parent` becomes `null`.
- Writing `null`: removes the content.
- If the content is `addView()`ed somewhere else: `contentView` becomes `null`.
- Writing the same view that is already there: nothing changes.

### Invalid values

- Not a view: throws `TypeError`: `Failed to set the 'contentView' property on 'HorizontalScrollView': the value is not of type 'View'.`
- This `HorizontalScrollView` itself, or one of its ancestors: throws `DOMException` whose `name` is `HierarchyRequestError`: `Failed to set the 'contentView' property on 'HorizontalScrollView': the new content is this view or one of its ancestors`

After a throw, the content doesn't change.

## Examples

```js
const strip = new HorizontalScrollView();
const row = new LinearLayout();
strip.contentView = row;
console.log(row.parent === strip);
strip.contentView = null;
console.log(row.parent);
```

**Result**: The console prints `true`, then `null`.

## Corresponding Android API

In Java, `addView(child)` puts the content in, `removeAllViews()` removes it, and `getChildAt(0)` reads it. JS combines them into one readable and writable property. In Java, adding a second child throws; in JS, writing new content replaces the old.

## See also

- [`HorizontalScrollView`](../horizontal-scroll-view.md)
- [`ScrollView.contentView`](../scroll-view/contentview.md)
