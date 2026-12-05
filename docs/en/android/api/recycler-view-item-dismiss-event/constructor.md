---
type: reference
---

# `RecyclerViewItemDismissEvent()` constructor

The **`RecyclerViewItemDismissEvent()`** constructor creates a [`RecyclerViewItemDismissEvent`](../recycler-view-item-dismiss-event.md).

## Syntax

```
new RecyclerViewItemDismissEvent(type)
new RecyclerViewItemDismissEvent(type, { view, id, direction, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. What the list dispatches is `'itemdismiss'`.

**`options.view`**

Optional, corresponds to [`view`](../recycler-view-item-event/view.md). A view or `null`; when not given, it is `null`.

**`options.id`**

Optional, corresponds to [`id`](../recycler-view-item-event/id.md). Stored as is, without conversion or checking. When not given, it is `null`.

**`options.direction`**

Optional, corresponds to [`direction`](direction.md). Converted to a string with `String()`, and `null` gives `''`. Whether it is a direction name isn't checked. When not given, it is `''`.

**`options.cancelable`**

Optional, a boolean, converted by truthiness. When not given, it is `false`. To try out `preventDefault()` in a listener, give `true`.

When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

The new `RecyclerViewItemDismissEvent`.

### Exceptions

**`TypeError`**

- The event name wasn't passed: `Failed to construct 'RecyclerViewItemDismissEvent': 1 argument required, but only 0 present.`
- `options.view` is neither a view nor `null`: for example `RecyclerViewItemDismissEvent: init.view must be null or a View, got "x"`.
- Called as a function, without `new`.

## Examples

```js
const event = new RecyclerViewItemDismissEvent('itemdismiss', { id: 'a', direction: 'left', cancelable: true });
console.log(event.id, event.direction, event.cancelable, event instanceof RecyclerViewItemEvent);
```

**Result**: The console prints `a left true true`.

An `itemdismiss` you dispatch yourself only runs the listeners, and doesn't remove from `items`.

## Corresponding Android API

There is no corresponding system API. When an item is swiped away, the runtime puts the direction's name into the event object.

## See also

- [`RecyclerViewItemDismissEvent`](../recycler-view-item-dismiss-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you built yourself
