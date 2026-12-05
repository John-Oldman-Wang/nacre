---
type: reference
---

# `BeforeInputEvent()` constructor

The **`BeforeInputEvent()`** constructor creates a [`BeforeInputEvent`](../before-input-event.md).

## Syntax

```
new BeforeInputEvent(type)
new BeforeInputEvent(type, { start, end, data, isComposing, cancelable })
```

### Parameters

**`type`**

The event name, a string. The runtime fires `'beforeinput'`.

**`options.start`**

Optional. Corresponds to the [`start`](start.md) property. Converted as an integer: `Number()`, then the fractional part is dropped. Defaults to `0`.

**`options.end`**

Optional. Corresponds to the [`end`](end.md) property. Converted the same way. Defaults to `0`.

**`options.data`**

Optional. Corresponds to the [`data`](data.md) property. Converted as a string (`String()`); `null` becomes the empty string. Defaults to the empty string.

**`options.isComposing`**

Optional. Corresponds to the [`isComposing`](iscomposing.md) property. Converted as a boolean. Defaults to `false`.

**`options.cancelable`**

A boolean. Optional, default `false`.

### Return value

The new `BeforeInputEvent`.

### Exceptions

**`TypeError`**

- `start` or `end` cannot be converted to a finite number, for example `BeforeInputEvent: init.start must be a finite number, got "abc"`.
- The event name is missing: `Failed to construct 'BeforeInputEvent': 1 argument required, but only 0 present.`
- Called as a function, without `new`.

## Examples

```js
const event = new BeforeInputEvent('beforeinput', { start: 1, end: 3, data: 'x', cancelable: true });
console.log(event.start, event.end, event.data, event.isComposing, event.cancelable);
```

**Result**: The console prints `1 3 x false true`.

## Corresponding Android API

There is no corresponding Java API. Before the user changes the content, the runtime puts the range and text of the change into the event object.

## See also

- [`BeforeInputEvent`](../before-input-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): fire an event you created yourself
