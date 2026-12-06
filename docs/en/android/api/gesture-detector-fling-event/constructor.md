---
type: reference
---

# `GestureDetectorFlingEvent()` constructor

The **`GestureDetectorFlingEvent()`** constructor creates a [`GestureDetectorFlingEvent`](../gesture-detector-fling-event.md).

The runtime creates it itself when the detector dispatches `fling`. App code can use it to build an event object and dispatch it with [`dispatchEvent()`](../../../api/event-target/dispatchevent.md) to try out listeners.

## Syntax

```
new GestureDetectorFlingEvent(type)
new GestureDetectorFlingEvent(type, { motionEvent, downEvent, velocityX, velocityY, cancelable })
```

### Parameters

**`type`**

The event name, a string.

**`options.motionEvent`**

Optional. Corresponds to the inherited [`motionEvent`](../gesture-detector-event/motionevent.md): a [`MotionEvent`](../motion-event.md), or `null`. If omitted, it is `null`.

**`options.downEvent`**

Optional. Corresponds to [`downEvent`](downevent.md): a `MotionEvent`, or `null`. If omitted, it is `null`.

**`options.velocityX`**, **`options.velocityY`**

Optional. Correspond to [`velocityX`](velocityx.md) and [`velocityY`](velocityy.md), in dp/s. Converted with `Number()`: `'-3'` gives `-3`. If omitted, it is `0`.

**`options.cancelable`**

Optional boolean. The default is `false`.

### Return value

The new `GestureDetectorFlingEvent`. It is also an instance of [`GestureDetectorEvent`](../gesture-detector-event.md).

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'GestureDetectorFlingEvent': 1 argument required, but only 0 present.`
- `motionEvent` is neither a `MotionEvent` nor `null`: `GestureDetectorFlingEvent: init.motionEvent must be null or a MotionEvent, got an Object` (when a plain object is passed).
- `downEvent` is neither a `MotionEvent` nor `null`: `GestureDetectorFlingEvent: init.downEvent must be null or a MotionEvent, got an Object` (when a plain object is passed).
- `velocityX` or `velocityY` can't be converted to a finite number, for example `GestureDetectorFlingEvent: init.velocityX must be a finite number, got "abc"`.
- Called as a function, without `new`.

## Examples

```js
const event = new GestureDetectorFlingEvent('fling', { velocityX: 12, velocityY: -3 });
console.log(event.velocityX, event.velocityY);
```

**Result**: The console prints `12 -3`.

## Corresponding Android API

There is no corresponding system API. When the detector's `onFling` callback arrives, the runtime puts the values it received into the event object.

## See also

- [`GestureDetectorFlingEvent`](../gesture-detector-fling-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)
