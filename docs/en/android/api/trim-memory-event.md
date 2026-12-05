---
type: reference
native: android.content.ComponentCallbacks2
status: partial
---

# `TrimMemoryEvent`

**`TrimMemoryEvent`** is the event object of the [`trimmemory`](application/trimmemory-event.md) event on `application`: the system wants the app to free memory. It carries how tight memory is, [`level`](trim-memory-event/level.md).

**Inheritance**: [`Event`](../../api/event.md) → `TrimMemoryEvent`

## Constructor

[`TrimMemoryEvent()`](trim-memory-event/constructor.md)

Creates an event object yourself, to dispatch with `dispatchEvent()` and simulate a low-memory warning in a test.

## Instance properties

It also inherits the properties of [`Event`](../../api/event.md).

| Property | Description |
| --- | --- |
| [`level`](trim-memory-event/level.md) <small>read-only</small> | How tight memory is, a string |

The property is on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get it; read it directly.

## Which events are this class

| Object | Event |
| --- | --- |
| [`Application`](application.md) | [`trimmemory`](application/trimmemory-event.md) |

A `trimmemory` dispatched by the runtime can't be canceled: `cancelable` is `false` and `preventDefault()` has no effect. `target` is `application`.

## Examples

```js
application.addEventListener('trimmemory', (e) => {
  console.log(e instanceof TrimMemoryEvent, e.level);
});
```

**Effect**: Run `adb shell am send-trim-memory com.example.shop RUNNING_LOW` on the computer, and the console prints `true runningLow`.

## Corresponding Android API

`ComponentCallbacks2.onTrimMemory(int level)`. In Java the level is the integer parameter of the callback; here it is the string `level` on the event object.

## See also

- [`trimmemory`](application/trimmemory-event.md)
- [Handle activities and their lifecycle](../guides/activities.md)
