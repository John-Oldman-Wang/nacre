---
type: reference
---

# `RecyclerViewItemMoveEvent()` constructor

The **`RecyclerViewItemMoveEvent()`** constructor creates a [`RecyclerViewItemMoveEvent`](../recycler-view-item-move-event.md).

## Syntax

```
new RecyclerViewItemMoveEvent(type)
new RecyclerViewItemMoveEvent(type, { view, id, from, to, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. What the list dispatches is `'itemmove'`.

**`options.view`**

Optional, corresponds to [`view`](../recycler-view-item-event/view.md). A view or `null`; when not given, it is `null`.

**`options.id`**

Optional, corresponds to [`id`](../recycler-view-item-event/id.md). Stored as is, without conversion or checking. When not given, it is `null`.

**`options.from`**, **`options.to`**

Optional, correspond to [`from`](from.md) and [`to`](to.md). Converted with `Number()` and then truncated toward zero. When not given, they are `0`.

**`options.cancelable`**

Optional, a boolean, converted by truthiness. When not given, it is `false`. To try out `preventDefault()` in a listener, give `true`.

When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

The new `RecyclerViewItemMoveEvent`.

### Exceptions

**`TypeError`**

- The event name wasn't passed: `Failed to construct 'RecyclerViewItemMoveEvent': 1 argument required, but only 0 present.`
- `options.view` is neither a view nor `null`: for example `RecyclerViewItemMoveEvent: init.view must be null or a View, got "x"`.
- `options.from` or `options.to` isn't a finite number: for example `RecyclerViewItemMoveEvent: init.from must be a finite number, got "x"`.
- Called as a function, without `new`.

## Examples

```js
const event = new RecyclerViewItemMoveEvent('itemmove', { id: 'a', from: 1, to: 3, cancelable: true });
event.preventDefault();
console.log(event.id, event.from, event.to, event.defaultPrevented);
```

**Result**: The console prints `a 1 3 true`.

An `itemmove` you dispatch yourself only runs the listeners, and doesn't move `items`.

## Corresponding Android API

There is no corresponding system API. When the dragged item passes its neighbor, the runtime puts the two indexes into the event object.

## See also

- [`RecyclerViewItemMoveEvent`](../recycler-view-item-move-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you built yourself
