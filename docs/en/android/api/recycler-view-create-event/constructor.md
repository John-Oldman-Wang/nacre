---
type: reference
---

# `RecyclerViewCreateEvent()` constructor

The **`RecyclerViewCreateEvent()`** constructor creates a [`RecyclerViewCreateEvent`](../recycler-view-create-event.md).

## Syntax

```
new RecyclerViewCreateEvent(type)
new RecyclerViewCreateEvent(type, { viewType, view, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. What the list dispatches is `'createview'`.

**`options.viewType`**

Optional, corresponds to [`viewType`](viewtype.md). Converted to a string with `String()`, and `null` gives `''`. When not given, it is `''`.

**`options.view`**

Optional, corresponds to the initial value of [`view`](view.md). A view or `null`; when not given, it is `null`. Only whether it is a view is checked here, not whether it has a parent view.

**`options.cancelable`**

Optional, a boolean, converted by truthiness. When not given, it is `false`.

When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

The new `RecyclerViewCreateEvent`.

### Exceptions

**`TypeError`**

- The event name wasn't passed: `Failed to construct 'RecyclerViewCreateEvent': 1 argument required, but only 0 present.`
- `options.view` is neither a view nor `null`: for example `RecyclerViewCreateEvent: init.view must be null or a View, got "x"`.
- Called as a function, without `new`.

## Examples

```js
const event = new RecyclerViewCreateEvent('createview', { viewType: 'header' });
console.log(event.viewType, event.view, event.cancelable);
```

**Result**: The console prints `header null false`.

```js
const list = new RecyclerView();
list.addEventListener('createview', (e) => {
  e.view = new TextView();
});
const event = new RecyclerViewCreateEvent('createview', { viewType: 'default' });
list.dispatchEvent(event);
console.log(event.view instanceof TextView);
```

**Result**: The console prints `true`. An event you dispatch yourself only runs the listeners; the view written into it doesn't become a row of the list.

## Corresponding Android API

There is no corresponding system API. When the system needs a new row, the runtime puts the row's kind into the event object.

## See also

- [`RecyclerViewCreateEvent`](../recycler-view-create-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you built yourself
