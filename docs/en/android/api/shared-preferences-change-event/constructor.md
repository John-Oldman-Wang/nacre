---
type: reference
---

# `SharedPreferencesChangeEvent()` constructor

The **`SharedPreferencesChangeEvent()`** constructor creates a [`SharedPreferencesChangeEvent`](../shared-preferences-change-event.md).

## Syntax

```
new SharedPreferencesChangeEvent(type)
new SharedPreferencesChangeEvent(type, { key, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The storage dispatches `'change'`.

**`options.key`**

Optional, corresponds to [`key`](key.md). A string or `null`: `null` stays `null`, and any other value is converted to a string with `String()`. If omitted, it is `null`.

**`options.cancelable`**

Optional, a boolean, converted as a truthy or falsy value. If omitted, it is `false`.

When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

The new `SharedPreferencesChangeEvent`.

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'SharedPreferencesChangeEvent': 1 argument required, but only 0 present.`
- Called as a function, without `new`.

## Examples

```js
const event = new SharedPreferencesChangeEvent('change', { key: 'theme' });
console.log(event.key, event.cancelable);
console.log(new SharedPreferencesChangeEvent('change').key);
```

**Result**: the console prints `theme false`, then `null`.

```js
const storage = application.storage;
storage.addEventListener('change', (e) => {
  console.log('Received:', e.key);
});
storage.dispatchEvent(new SharedPreferencesChangeEvent('change', { key: 'theme' }));
```

**Result**: the console prints `Received: theme`. An event you dispatch yourself runs the listener on the spot, and the values in the storage do not change.

## Corresponding Android API

There is no corresponding system API. When a value in the storage changes, the runtime puts the changed key into the event object.

## See also

- [`SharedPreferencesChangeEvent`](../shared-preferences-change-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you built yourself
