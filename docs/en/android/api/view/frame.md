---
type: reference
native: "android.view.View#getLeft"
---

# `View`: `frame` property

The read-only **`frame`** property is the view's position and size after the system lays it out: the coordinates of its top-left corner relative to the parent's top-left corner, plus the width and height, all in [dp](../units.md).

## Value

A frozen object `{ x, y, width, height }`, or `null`.

| Field | Meaning |
| --- | --- |
| `x` | How far the view's left edge is from the parent's left edge, in dp |
| `y` | How far the view's top edge is from the parent's top edge, in dp |
| `width` | The view's width, in dp |
| `height` | The view's height, in dp |

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`. The object you read is frozen, and changing its fields throws `TypeError` too.
- `null` while the view is free.
- Also `null` right after the view is put into an activity and before the system has laid it out: the system lays out after the current piece of JS has finished running. Listen for [`layoutchange`](layoutchange-event.md) and read it when the event arrives.
- `null` again after it is taken off the activity.
- The origin of the coordinates is the parent's top-left corner, with x increasing to the right and y downward, also in right-to-left languages. The parent's padding doesn't affect the origin: `x` is counted from the parent's left edge, not from inside the padding. An activity's [`contentView`](../activity/contentview.md) has no parent, and its `x` and `y` are relative to the activity's content area.
- The value is the number of pixels the system laid out divided by the activity's density, not rounded, and may be fractional: on a Pixel 6 (420 dpi, where 1 dp is 2.625 pixels), a view written 100 dp wide lays out to 263 pixels, and `frame.width` reads 100.19.
- It is the position given by layout, and doesn't include transforms such as [`translationX`](translationx.md), [`scaleX`](scalex.md), and [`rotation`](rotation.md): when an animation changes the translation, `frame` doesn't change.
- Every read asks the system once and gives a new object. When the value changes, [`layoutchange`](layoutchange-event.md) is dispatched.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const root = new FrameLayout();
  const box = new View();
  box.layout = { width: 120, height: 80, gravity: ['centerHorizontal', 'centerVertical'] };
  root.addView(box);
  e.activity.contentView = root;
  console.log(box.frame);
  box.addEventListener('layoutchange', () => {
    const f = box.frame;
    if (f === null) return;
    console.log(f.width, f.height);
  });
});
```

**Result**: The console first prints `null` (not laid out yet), and after layout prints `120 80`. `box` is at the center of the activity.

## Corresponding Android API

`View.getLeft()`, `getTop()`, `getWidth()`, and `getHeight()`, merged into one object, with the unit changed from pixels to dp. Java gives 0 before the first layout; here it is `null`, and `frame !== null` means a layout has happened, which is like Java's `isLaidOut()`.

## See also

- [`layoutchange`](layoutchange-event.md): the position or size changed
- [`locationInWindow`](locationinwindow.md), [`locationOnScreen`](locationonscreen.md): the position in the window and on the screen
- [`measure()`](measure.md): measure once under conditions, without laying out
- [How the runtime works](../how-it-works.md#js-and-the-interface-are-on-the-same-thread): when layout happens
