---
type: reference
---

# `RecyclerViewScrollEvent()` constructor

The **`RecyclerViewScrollEvent()`** constructor creates a [`RecyclerViewScrollEvent`](../recycler-view-scroll-event.md).

## Syntax

```
new RecyclerViewScrollEvent(type)
new RecyclerViewScrollEvent(type, { dx, dy, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. What the list dispatches is `'scroll'`.

**`options.dx`**

Optional, corresponds to [`dx`](dx.md). Converted with `Number()`, and can be fractional. When not given, it is `0`.

**`options.dy`**

Optional, corresponds to [`dy`](dy.md). Converted with `Number()`, and can be fractional. When not given, it is `0`.

**`options.cancelable`**

Optional, a boolean, converted by truthiness. When not given, it is `false`.

When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

The new `RecyclerViewScrollEvent`.

### Exceptions

**`TypeError`**

- The event name wasn't passed: `Failed to construct 'RecyclerViewScrollEvent': 1 argument required, but only 0 present.`
- `options.dx` or `options.dy` isn't a finite number: for example `RecyclerViewScrollEvent: init.dx must be a finite number, got "x"`.
- Called as a function, without `new`.

## Examples

```js
const event = new RecyclerViewScrollEvent('scroll', { dx: 1, dy: 2.5 });
console.log(event.dx, event.dy);
```

**Result**: The console prints `1 2.5`.

## Corresponding Android API

There is no corresponding system API. When the list scrolls, the runtime converts the distance the system gives to dp and puts it into the event object.

## See also

- [`RecyclerViewScrollEvent`](../recycler-view-scroll-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you built yourself
