---
type: reference
---

# `RecyclerViewItemOffsetEvent()` constructor

The **`RecyclerViewItemOffsetEvent()`** constructor creates a [`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md).

## Syntax

```
new RecyclerViewItemOffsetEvent(type)
new RecyclerViewItemOffsetEvent(type, { view, id, dx, dy, isActive, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. What the list dispatches are `'itemdragmove'` and `'itemswipemove'`.

**`options.view`**

Optional, corresponds to [`view`](../recycler-view-item-event/view.md). A view or `null`; when not given, it is `null`.

**`options.id`**

Optional, corresponds to [`id`](../recycler-view-item-event/id.md). Stored as is, without conversion or checking. When not given, it is `null`.

**`options.dx`**, **`options.dy`**

Optional, correspond to [`dx`](dx.md) and [`dy`](dy.md). Converted with `Number()`, and can be fractional or negative. When not given, they are `0`.

**`options.isActive`**

Optional, corresponds to [`isActive`](isactive.md). Converted by truthiness. When not given, it is `false`.

**`options.cancelable`**

Optional, a boolean, converted by truthiness. When not given, it is `false`. To try out `preventDefault()` in a listener, give `true`.

When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

The new `RecyclerViewItemOffsetEvent`.

### Exceptions

**`TypeError`**

- The event name wasn't passed: `Failed to construct 'RecyclerViewItemOffsetEvent': 1 argument required, but only 0 present.`
- `options.view` is neither a view nor `null`: for example `RecyclerViewItemOffsetEvent: init.view must be null or a View, got "x"`.
- `options.dx` or `options.dy` isn't a finite number: for example `RecyclerViewItemOffsetEvent: init.dx must be a finite number, got "x"`.
- Called as a function, without `new`.

## Examples

```js
const cell = new TextView();
const event = new RecyclerViewItemOffsetEvent('itemdragmove', { view: cell, id: 1, dx: 2, dy: -3.5, isActive: true });
console.log(event.id, event.dx, event.dy, event.isActive, event instanceof RecyclerViewItemEvent);
```

**Result**: The console prints `1 2 -3.5 true true`.

## Corresponding Android API

There is no corresponding system API. On each frame of a drag or swipe, the runtime converts the distance of the row from its original position to dp and puts it into the event object.

## See also

- [`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you built yourself
