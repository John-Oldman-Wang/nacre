---
type: reference
native: UIViewAnimatingEvent()
---

# `UIViewAnimatingEvent()` constructor

The **`UIViewAnimatingEvent()`** constructor creates a `UIViewAnimatingEvent`.

## Syntax

```
new UIViewAnimatingEvent(type, { position, cancelable })
```

### Parameters

**`type`**

The event name, a string. To simulate `finish`, write `'finish'`.

**`options.position`**

Required. Corresponds to the [`position`](position.md) property. One of `'end'`, `'start'`, and `'current'`; converted to a string (`String()`) before comparing.

**`options.cancelable`**

A boolean. Optional; defaults to `false`.

### Return value

The new `UIViewAnimatingEvent`.

### Exceptions

**`TypeError`**

- No event name is passed: `Failed to construct 'UIViewAnimatingEvent': 1 argument required, but only 0 present.`
- No `position` is passed: `Failed to construct 'UIViewAnimatingEvent': position is required`.
- `position` isn't one of the three names: `UIViewAnimatingEvent: init.position has no value "middle"; expected one of: end, start, current`.
- It is called as a function, without `new`.

## Examples

```js
const event = new UIViewAnimatingEvent('finish', { position: 'start' });
console.log(event.position);
```

**Result**: The console prints `start`.

## Corresponding iOS API

There is no corresponding system API. When an animation ends, the runtime puts the position received by the completion handler into the event object.

## See also

- [`UIViewAnimatingEvent`](../ui-view-animating-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md): fires an event you built
