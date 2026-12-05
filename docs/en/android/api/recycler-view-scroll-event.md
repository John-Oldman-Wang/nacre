---
type: reference
native: androidx.recyclerview.widget.RecyclerView.OnScrollListener
status: partial
---

# `RecyclerViewScrollEvent`

**`RecyclerViewScrollEvent`** represents the list having scrolled a distance: the [`scroll`](recycler-view/scroll-event.md) event on a list is one. [`dx`](recycler-view-scroll-event/dx.md) and [`dy`](recycler-view-scroll-event/dy.md) are how far it scrolled this time, in [dp](units.md).

The list has no scroll position you can read or write; this event gives a distance, not where the list ended up. See [`RecyclerView`](recycler-view.md#there-is-no-absolute-scroll-position). The `scroll` on other views is a plain [`Event`](../../api/event.md) carrying no data; only the one on a list is this class.

**Inheritance**: [`Event`](../../api/event.md) → `RecyclerViewScrollEvent`

## Constructor

[`RecyclerViewScrollEvent()`](recycler-view-scroll-event/constructor.md)

Creates a `RecyclerViewScrollEvent`. The list creates it itself when it dispatches `scroll`; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](../../api/event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits properties from [`Event`](../../api/event.md); the most commonly used are `type` and `target`. All the properties in the table below are read-only, and assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`dx`](recycler-view-scroll-event/dx.md) <small>read-only</small> | How far it scrolled horizontally this time, in dp |
| [`dy`](recycler-view-scroll-event/dy.md) <small>read-only</small> | How far it scrolled vertically this time, in dp |

These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them one by one. See [Events with fields](../../api/event.md#events-with-fields).

## Which events are this class

| Object | Event |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | [`scroll`](recycler-view/scroll-event.md) |

It can't be canceled: `cancelable` is `false`, and `preventDefault()` has no effect.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = Array.from({ length: 100 }, (_, i) => 'r' + i);
let total = 0;
list.addEventListener('scroll', (e) => {
  total += e.dy;
  console.log('this time', e.dy, 'total', total);
});
```

**Effect**: After the rows are created in `createview` and the list is put in an activity, each time it scrolls, the console prints the number of dp it scrolled vertically this time and the total since the start. On a Pixel 6 (Android 17), the `dy` received after `scrollBy(0, 320)` is `320`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `onScrolled(recyclerView, dx, dy)` of `rv.addOnScrollListener(listener)` | `scroll` event |
| The `dx` and `dy` parameters (pixels) | `event.dx` and `event.dy` (dp) |

## See also

- [`scroll`](recycler-view/scroll-event.md): when it is dispatched
- [`scrollstatechange`](recycler-view/scrollstatechange-event.md): scrolling starts and stops
- [`RecyclerView`](recycler-view.md)
