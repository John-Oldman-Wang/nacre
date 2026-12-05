---
type: reference
native: "android.view.View#performClick"
---

# `View`: `performClick()` method

The **`performClick()`** method taps the view from code: it dispatches the [`click`](click-event.md) event, the same as when the user taps.

## Syntax

```
performClick()
```

### Parameters

None.

### Return value

A boolean: `true` when the view has a `click` listener, and `false` when it doesn't.

### Exceptions

**`DOMException`**

Called while the view is free, throws `InvalidStateError`: `Failed to execute 'performClick': the view is not attached to an activity`.

## Description

- The `click` event isn't dispatched on the spot at the call: the listener runs after `performClick()` returns and the current code finishes.
- It doesn't dispatch touch events such as [`touchstart`](touchstart-event.md) and [`touchend`](touchend-event.md).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const button = new TextView();
  button.text = 'Refresh';
  button.addEventListener('click', () => console.log('Refreshed'));
  e.activity.contentView = button;
  console.log(button.performClick());
  console.log('Call finished');
});
```

**Result**: The console prints `true`, `Call finished` and `Refreshed`, in that order.

## Corresponding Android API

`View.performClick()`.

## See also

- [`click` event](click-event.md)
- [`performLongClick()`](performlongclick.md)
- [Responding to touch and gestures](../../guides/touch.md#triggering-a-tap-from-code)
