---
type: reference
---

# `TrimMemoryEvent()` constructor

The **`TrimMemoryEvent()`** constructor creates a [`TrimMemoryEvent`](../trim-memory-event.md).

The `trimmemory` that `application` dispatches is created by the runtime. If you create one yourself and dispatch it on `application`, the `trimmemory` listeners are called and nothing happens on the system side. Use it to simulate a low-memory warning in a test.

## Syntax

```
new TrimMemoryEvent(type)
new TrimMemoryEvent(type, { level, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string by `String()`. To simulate a low-memory warning, write `'trimmemory'`.

**`options.level`**

Optional, corresponds to [`level`](level.md). For the values, see the table in [`level`](level.md); converted to a string by `String()`.

**`options.cancelable`**

Optional, a boolean, converted by truthiness. If omitted, it is `false`.

When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

The new `TrimMemoryEvent`.

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'TrimMemoryEvent': 1 argument required, but only 0 present.`
- Called as a function, without `new`.

## Examples

```js
/** @type {Map<string, ArrayBuffer>} */
const cache = new Map();
cache.set('a', new ArrayBuffer(1024));

application.addEventListener('trimmemory', (e) => {
  if (e.level === 'runningLow' || e.level === 'runningCritical') cache.clear();
});

application.dispatchEvent(new TrimMemoryEvent('trimmemory', { level: 'runningLow' }));
console.log(cache.size);
```

**Result**: The console prints `0`. `dispatchEvent()` calls the listeners right away, and the cache is already cleared.

## Corresponding Android API

There is no corresponding system API. When the system calls `ComponentCallbacks2.onTrimMemory(level)`, the runtime creates this event object.

## See also

- [`TrimMemoryEvent`](../trim-memory-event.md)
- [`trimmemory`](../application/trimmemory-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you created yourself
