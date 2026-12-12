---
type: reference
native: UIPasteboardChangeEvent()
---

# `UIPasteboardChangeEvent()` constructor

The **`UIPasteboardChangeEvent()`** constructor creates a `UIPasteboardChangeEvent`.

## Syntax

```
new UIPasteboardChangeEvent(type)
new UIPasteboardChangeEvent(type, { typesAdded, typesRemoved, cancelable })
```

### Parameters

**`type`**

The event name, a string.

**`options.typesAdded`**

Optional. Corresponds to the [`typesAdded`](typesadded.md) property. An array, or another iterable object; it is converted to an array and frozen. When omitted, it is an empty array.

**`options.typesRemoved`**

Optional. Corresponds to the [`typesRemoved`](typesremoved.md) property; the same rules as `typesAdded`.

**`options.cancelable`**

A boolean. Optional; defaults to `false`.

### Return value

The new `UIPasteboardChangeEvent`.

### Exceptions

**`TypeError`**

- `typesAdded` or `typesRemoved` is not iterable: `UIPasteboardChangeEvent: init.typesAdded must be an array, got …`.
- No event name is passed: `Failed to construct 'UIPasteboardChangeEvent': 1 argument required, but only 0 present.`
- It is called as a function, without `new`.

## Examples

```js
const event = new UIPasteboardChangeEvent('change', { typesAdded: ['a'], typesRemoved: ['b'] });
console.log(event.typesAdded, event.typesRemoved);
```

**Result**: The console prints `["a"] ["b"]`.

## Corresponding iOS API

There is no corresponding system API. When the system notification arrives, the runtime puts the values it carries into the event object.

## See also

- [`UIPasteboardChangeEvent`](../ui-pasteboard-change-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md): fires an event you built
