---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.OnScrollListener#onScrolled"
---

# `RecyclerViewScrollEvent`: `dy` property

The **`dy`** read-only property is how far the list scrolled vertically this time, in [dp](../units.md).

## Value

A number, which can be fractional or negative.

- Read-only. Assigning to it throws `TypeError`.
- It is the distance this time, not where the list ended up. To know how far it has scrolled from the top, read the list's [`verticalScrollOffset`](../recycler-view/verticalscrolloffset.md), or add up each `dy` yourself.
- Positive means the content moved up, revealing the items below, in the same direction as the `dy` of [`scrollBy()`](../recycler-view/scrollby.md). On a Pixel 6 (Android 17), the `dy` received after `scrollBy(0, 320)` was `320`.
- Negative means the content moved down, revealing the items above.
- When the system has finished a layout pass and the visible range changed, the list also dispatches a `scroll`, and then `dx` and `dy` are both 0.
- When created with [`new`](constructor.md) without giving it, it is `0`.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = Array.from({ length: 100 }, (_, i) => 'r' + i);
const toolbar = new LinearLayout();
list.addEventListener('scroll', (e) => {
  if (e.dy > 0) toolbar.visibility = 'gone';
  else if (e.dy < 0) toolbar.visibility = 'visible';
});
```

**Effect**: After the rows are created in `createview` and the list is put in an activity, `toolbar` is hidden when the list scrolls down and shown when it scrolls back. The times when `dy` is 0 change nothing.

## Corresponding Android API

The `dy` parameter of `RecyclerView.OnScrollListener.onScrolled(RecyclerView recyclerView, int dx, int dy)`. Java uses pixels; here it is converted to dp.

## See also

- [`dx`](dx.md): how far it scrolled horizontally
- [`scroll`](../recycler-view/scroll-event.md)
- [`RecyclerViewScrollEvent`](../recycler-view-scroll-event.md)
