---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.OnScrollListener#onScrolled"
---

# `RecyclerView`: `scroll` event

The **`scroll`** event is dispatched after the list scrolls, and the event object carries how far it scrolled this time.

## Syntax

```
list.addEventListener('scroll', (event) => { })
```

## Event object

[`RecyclerViewScrollEvent`](../recycler-view-scroll-event.md), which carries two read-only fields besides `type` and `target`:

**[`dx`](../recycler-view-scroll-event/dx.md)**

How far it scrolled horizontally this time, in [dp](../units.md). Positive means the content moved left (you see the items on the right), and negative is the opposite.

**[`dy`](../recycler-view-scroll-event/dy.md)**

How far it scrolled vertically this time, in dp. Positive means the content moved up (you see the items below), and negative is the opposite.

- It can't be canceled: `cancelable` is `false`.

## When it is dispatched

- The list scrolled, whether by a finger swipe, a fling still gliding, or code calling methods such as [`scrollBy()`](scrollby.md) and [`smoothScrollBy()`](smoothscrollby.md). While scrolling, the system dispatches it once per scroll step, and `dx` and `dy` are the distance of that step.
- It is also dispatched when the system has finished a layout pass and the visible range changed, and then `dx` and `dy` are both `0`. For example, when the list has just been put in an activity and laid out its first screen, after [`scrollToPosition()`](scrolltoposition.md) jumps, and after items are added or removed.
- It is dispatched one turn later: when `scrollBy()` returns, the event hasn't arrived yet, and the callback runs after the current code finishes. The scroll position read when the callback runs is the system's at that moment, not necessarily the one at dispatch.
- `scroll` on a list is a `RecyclerViewScrollEvent`; [`scroll`](../view/scroll-event.md) on other views is an `Event` with no fields.

On a Pixel 6 (Android 17), after `scrollBy(0, 320)`, one `scroll` is received with `dx` of `0` and `dy` of `320`.

## Examples

```js
const list = new RecyclerView();
const lm = new LinearLayoutManager();
list.layoutManager = lm;
let loading = false;

list.addEventListener('scroll', (e) => {
  if (e.dy <= 0 || loading) return;
  const last = lm.lastVisibleItemPosition;
  if (last !== null && last >= list.items.length - 5) {
    loading = true;
    console.log('load next page');
  }
});
```

**Effect**: After the list is put in an activity, scrolling down until 5 or fewer items remain at the end makes the console print `load next page` once. Scrolling up doesn't trigger it. When loading is done, write `loading` back to `false`.

## Corresponding Android API

`OnScrollListener.onScrolled(RecyclerView, int dx, int dy)` in `RecyclerView.addOnScrollListener()`. Java's `dx` and `dy` are pixels; here they are dp. There is no listener object to create; use `addEventListener('scroll', …)` directly.

## See also

- [`scrollstatechange`](scrollstatechange-event.md): scrolling starts and stops
- [`RecyclerViewScrollEvent`](../recycler-view-scroll-event.md)
- [Making a list](../../guides/lists.md#load-more-near-the-end)
