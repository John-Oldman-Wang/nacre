---
type: reference
---

# `AccessibilityActionEvent()` constructor

The **`AccessibilityActionEvent()`** constructor creates an [`AccessibilityActionEvent`](../accessibility-action-event.md).

## Syntax

```
new AccessibilityActionEvent(type, { action, cancelable })
new AccessibilityActionEvent(type, { custom, cancelable })
```

### Parameters

**`type`**

The event name, a string. The runtime fires `'accessibilityaction'`.

**`options.action`**

Corresponds to the [`action`](action.md) property. Converted as a string (`String()`). It is not checked against the names of the standard actions.

**`options.custom`**

Corresponds to the [`custom`](custom.md) property. Converted as a string (`String()`).

Exactly one of `action` and `custom` must be given; a value of `null` or `undefined` counts as not given.

**`options.cancelable`**

A boolean. Optional, default `false`.

### Return value

The new `AccessibilityActionEvent`.

### Exceptions

**`TypeError`**

- The event name is missing: `Failed to construct 'AccessibilityActionEvent': 1 argument required, but only 0 present.`
- `options` is missing, or neither `action` nor `custom` is given: `Failed to construct 'AccessibilityActionEvent': init.action or init.custom is required`
- Both are given: `Failed to construct 'AccessibilityActionEvent': give either init.action or init.custom, not both`
- Called as a function, without `new`.

## Examples

```js
const event = new AccessibilityActionEvent('accessibilityaction', { action: 'click', cancelable: true });
console.log(event.action, event.custom, event.cancelable);
```

**Result**: The console prints `click null true`.

## Corresponding Android API

There is no corresponding Java API. When the system asks a view to perform an action, the runtime puts the name of the action into the event object.

## See also

- [`AccessibilityActionEvent`](../accessibility-action-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md): fire an event you created yourself
