---
type: reference
---

# `GestureDetectorPanEvent()` constructor

The **`GestureDetectorPanEvent()`** constructor creates a [`GestureDetectorPanEvent`](../gesture-detector-pan-event.md).

The runtime creates it itself when the detector dispatches `pan`. App code can use it to build an event object and dispatch it with [`dispatchEvent()`](../../../api/event-target/dispatchevent.md) to try out listeners.

## Syntax

```
new GestureDetectorPanEvent(type)
new GestureDetectorPanEvent(type, { motionEvent, downEvent, deltaX, deltaY, cancelable })
```

### Parameters

**`type`**

The event name, a string.

**`options.motionEvent`**

Optional. Corresponds to the inherited [`motionEvent`](../gesture-detector-event/motionevent.md): a [`MotionEvent`](../motion-event.md), or `null`. If omitted, it is `null`.

**`options.downEvent`**

Optional. Corresponds to [`downEvent`](downevent.md): a `MotionEvent`, or `null`. If omitted, it is `null`.

**`options.deltaX`**, **`options.deltaY`**

Optional. Correspond to [`deltaX`](deltax.md) and [`deltaY`](deltay.md), in dp. Converted with `Number()`. If omitted, it is `0`.

**`options.cancelable`**

Optional boolean. The default is `false`.

### Return value

The new `GestureDetectorPanEvent`. It is also an instance of [`GestureDetectorEvent`](../gesture-detector-event.md).

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'GestureDetectorPanEvent': 1 argument required, but only 0 present.`
- `motionEvent` is neither a `MotionEvent` nor `null`: `GestureDetectorPanEvent: init.motionEvent must be null or a MotionEvent, got an Object` (when a plain object is passed).
- `downEvent` is neither a `MotionEvent` nor `null`: `GestureDetectorPanEvent: init.downEvent must be null or a MotionEvent, got an Object` (when a plain object is passed).
- `deltaX` or `deltaY` can't be converted to a finite number, for example `GestureDetectorPanEvent: init.deltaX must be a finite number, got "abc"`.
- Called as a function, without `new`.

## Examples

```js
const event = new GestureDetectorPanEvent('pan', { deltaX: 12 });
console.log(event instanceof GestureDetectorEvent, event.deltaX, event.deltaY, event.downEvent);
```

**Result**: The console prints `true 12 0 null`.

## Corresponding Android API

There is no corresponding system API. When the detector's `onScroll` callback arrives, the runtime puts the values it received into the event object.

## See also

- [`GestureDetectorPanEvent`](../gesture-detector-pan-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)
