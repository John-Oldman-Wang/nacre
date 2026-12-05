---
type: reference
---

# `ImeActionEvent()` constructor

The **`ImeActionEvent()`** constructor creates an [`ImeActionEvent`](../ime-action-event.md).

## Syntax

```
new ImeActionEvent(type)
new ImeActionEvent(type, { action, cancelable })
```

### Parameters

**`type`**

The event name, a string. The runtime fires `'imeaction'`.

**`options.action`**

Optional. Corresponds to the [`action`](action.md) property. Converted as a string (`String()`); `null` becomes the empty string. It is not checked against the values of [`imeAction`](../edit-text/imeaction.md). Defaults to `'unspecified'`.

**`options.cancelable`**

A boolean. Optional, default `false`.

### Return value

The new `ImeActionEvent`.

### Exceptions

**`TypeError`**

- The event name is missing: `Failed to construct 'ImeActionEvent': 1 argument required, but only 0 present.`
- Called as a function, without `new`.

## Examples

```js
const event = new ImeActionEvent('imeaction', { action: 'done' });
console.log(event.action, event.cancelable);
```

**Result**: The console prints `done false`.

## Corresponding Android API

There is no corresponding Java API. When the user presses the action key, the runtime puts the action the system reported into the event object.

## See also

- [`ImeActionEvent`](../ime-action-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): fire an event you created yourself
