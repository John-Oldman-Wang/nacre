---
type: reference
---

# `RecyclerViewItemEvent()` constructor

The **`RecyclerViewItemEvent()`** constructor creates a [`RecyclerViewItemEvent`](../recycler-view-item-event.md).

## Syntax

```
new RecyclerViewItemEvent(type)
new RecyclerViewItemEvent(type, { view, id, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. What the list dispatches are `'itemdragstart'`, `'itemdragend'`, `'itemswipestart'`, and `'itemswipeend'`.

**`options.view`**

Optional, corresponds to [`view`](view.md). A view or `null`; when not given, it is `null`.

**`options.id`**

Optional, corresponds to [`id`](id.md). Stored as is, without conversion or checking. When not given, it is `null`.

**`options.cancelable`**

Optional, a boolean, converted by truthiness. When not given, it is `false`.

When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

The new `RecyclerViewItemEvent`.

### Exceptions

**`TypeError`**

- The event name wasn't passed: `Failed to construct 'RecyclerViewItemEvent': 1 argument required, but only 0 present.`
- `options.view` is neither a view nor `null`: for example `RecyclerViewItemEvent: init.view must be null or a View, got "x"`.
- Called as a function, without `new`.

## Examples

```js
const cell = new TextView();
const event = new RecyclerViewItemEvent('itemdragstart', { view: cell, id: 'a' });
console.log(event.view === cell, event.id, event.cancelable);
```

**Result**: The console prints `true a false`.

## Corresponding Android API

There is no corresponding system API. When a drag or swipe starts or ends, the runtime puts the row and the item's id into the event object.

## See also

- [`RecyclerViewItemEvent`](../recycler-view-item-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you built yourself
