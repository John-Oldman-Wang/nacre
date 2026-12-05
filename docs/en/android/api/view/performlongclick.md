---
type: reference
native: "android.view.View#performLongClick"
---

# `View`: `performLongClick()` method

The **`performLongClick()`** method long-presses the view from code: it dispatches the [`longclick`](longclick-event.md) event, the same as when the user long-presses.

## Syntax

```
performLongClick()
```

### Parameters

None.

### Return value

A boolean: `true` when the view has a `longclick` listener, and `false` when it doesn't.

### Exceptions

**`DOMException`**

Called while the view is free, throws `InvalidStateError`: `Failed to execute 'performLongClick': the view is not attached to an activity`.

## Description

- When there is a `longclick` listener, one `longclick` is dispatched afterward. Like other native events, it isn't dispatched on the spot at the call; see [How the runtime works](../how-it-works.md#events).
- It doesn't dispatch [`click`](click-event.md) or touch events.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const photo = new TextView();
  photo.text = 'Photo';
  e.activity.contentView = photo;
  console.log(photo.performLongClick());
  photo.addEventListener('longclick', () => console.log('Show the menu'));
  console.log(photo.performLongClick());
});
```

**Result**: The console first prints `false` (there is no listener yet) and `true`, and afterward prints `Show the menu` once.

## Corresponding Android API

`View.performLongClick()`.

## See also

- [`longclick` event](longclick-event.md)
- [`performClick()`](performclick.md)
