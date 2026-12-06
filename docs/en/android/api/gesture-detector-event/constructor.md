---
type: reference
---

# `GestureDetectorEvent()` constructor

The **`GestureDetectorEvent()`** constructor creates a [`GestureDetectorEvent`](../gesture-detector-event.md).

The runtime creates it itself when the detector dispatches an event. App code can use it to build an event object and dispatch it with [`dispatchEvent()`](../../../api/event-target/dispatchevent.md) to try out listeners.

## Syntax

```
new GestureDetectorEvent(type)
new GestureDetectorEvent(type, { motionEvent, cancelable })
```

### Parameters

**`type`**

The event name, a string.

**`options.motionEvent`**

Optional. Corresponds to [`motionEvent`](motionevent.md): a [`MotionEvent`](../motion-event.md), or `null`. It is stored as is, not copied. If omitted, it is `null`.

**`options.cancelable`**

Optional boolean. The default is `false`.

### Return value

The new `GestureDetectorEvent`.

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'GestureDetectorEvent': 1 argument required, but only 0 present.`
- `motionEvent` is neither a `MotionEvent` nor `null`, for example a plain object: `GestureDetectorEvent: init.motionEvent must be null or a MotionEvent, got an Object`.
- Called as a function, without `new`.

## Examples

```js
const detector = new GestureDetector();
detector.addEventListener('down', (e) => {
  console.log(e.motionEvent === touch);
});
const touch = new MotionEvent('touchstart', { pointers: [{ x: 10, y: 10 }], actionIndex: 0 });
detector.dispatchEvent(new GestureDetectorEvent('down', { motionEvent: touch }));
```

**Result**: The console prints `true`. `dispatchEvent()` only calls the listeners in JS.

## Corresponding Android API

There is no corresponding system API. When a callback of the detector arrives, the runtime puts the `MotionEvent` the callback received into the event object.

## See also

- [`GestureDetectorEvent`](../gesture-detector-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you built yourself
