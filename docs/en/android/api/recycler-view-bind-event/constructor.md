---
type: reference
---

# `RecyclerViewBindEvent()` constructor

The **`RecyclerViewBindEvent()`** constructor creates a [`RecyclerViewBindEvent`](../recycler-view-bind-event.md).

## Syntax

```
new RecyclerViewBindEvent(type, { id })
new RecyclerViewBindEvent(type, { view, id, position, viewType, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. What the list dispatches is `'bindview'`.

**`options.view`**

Optional, corresponds to [`view`](view.md). A view or `null`; when not given, it is `null`.

**`options.id`**

Required, corresponds to [`id`](id.md). Must be a string or an integer.

**`options.position`**

Optional, corresponds to [`position`](position.md). Converted with `Number()` and then truncated toward zero. When not given, it is `0`.

**`options.viewType`**

Optional, corresponds to [`viewType`](viewtype.md). Converted to a string with `String()`, and `null` gives `''`. When not given, it is `''`.

**`options.cancelable`**

Optional, a boolean, converted by truthiness. When not given, it is `false`.

### Return value

The new `RecyclerViewBindEvent`.

### Exceptions

**`TypeError`**

- The event name wasn't passed: `Failed to construct 'RecyclerViewBindEvent': 1 argument required, but only 0 present.`
- `options` is missing, `null`, or `options.id` is missing: `Failed to construct 'RecyclerViewBindEvent': init.id is required`.
- `options.id` is neither a string nor an integer: for example `RecyclerViewBindEvent: init.id: ids must be strings or integers, got {}`.
- `options.view` is neither a view nor `null`: for example `RecyclerViewBindEvent: init.view must be null or a View, got "x"`.
- `options.position` isn't a finite number: for example `RecyclerViewBindEvent: init.position must be a finite number, got "x"`.
- Called as a function, without `new`.

## Examples

```js
const cell = new TextView();
const event = new RecyclerViewBindEvent('bindview', { view: cell, id: 'a', position: 2.7, viewType: 'default' });
console.log(event.view === cell, event.id, event.position, event.viewType);
```

**Result**: The console prints `true a 2 default`. `position` was truncated toward zero to 2.

```js
const list = new RecyclerView();
list.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = 'item ' + String(e.id);
});
const cell = new TextView();
list.dispatchEvent(new RecyclerViewBindEvent('bindview', { view: cell, id: 7, position: 0, viewType: 'default' }));
console.log(cell.text);
```

**Result**: The console prints `item 7`. You can use this form to try out a `bindview` listener on its own.

## Corresponding Android API

There is no corresponding system API. When the system needs to fill a row, the runtime puts the row, the item's id, index, and kind into the event object.

## See also

- [`RecyclerViewBindEvent`](../recycler-view-bind-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you built yourself
