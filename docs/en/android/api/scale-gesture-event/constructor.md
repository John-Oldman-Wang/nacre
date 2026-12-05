---
type: reference
---

# `ScaleGestureEvent()` constructor

The **`ScaleGestureEvent()`** constructor creates a [`ScaleGestureEvent`](../scale-gesture-event.md).

The runtime creates it itself when the detector dispatches an event. App code can use it to build an event object and dispatch it with [`dispatchEvent()`](../../../api/event-target/dispatchevent.md) to try out listeners.

## Syntax

```
new ScaleGestureEvent(type)
new ScaleGestureEvent(type, { scaleFactor, focusX, focusY, currentSpan, currentSpanX, currentSpanY, previousSpan, previousSpanX, previousSpanY, timeDelta, eventTime, cancelable })
```

### Parameters

**`type`**

The event name, a string.

**`options.scaleFactor`**

Optional. Corresponds to [`scaleFactor`](scalefactor.md). Converted with `Number()`. If omitted, it is `1`.

**`options.focusX`**, **`options.focusY`**, **`options.currentSpan`**, **`options.currentSpanX`**, **`options.currentSpanY`**, **`options.previousSpan`**, **`options.previousSpanX`**, **`options.previousSpanY`**

Optional. Correspond to the properties of the same names, in dp. Converted with `Number()`. If omitted, it is `0`.

**`options.timeDelta`**, **`options.eventTime`**

Optional. Correspond to [`timeDelta`](timedelta.md) and [`eventTime`](eventtime.md), in milliseconds. Converted with `Number()`. If omitted, it is `0`.

**`options.cancelable`**

Optional boolean. The default is `false`.

### Return value

The new `ScaleGestureEvent`.

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'ScaleGestureEvent': 1 argument required, but only 0 present.`
- A number can't be converted to a finite number, for example `ScaleGestureEvent: init.scaleFactor must be a finite number, got "abc"`.
- Called as a function, without `new`.

## Examples

```js
const event = new ScaleGestureEvent('scale');
console.log(event.scaleFactor, event.focusX, event.currentSpan);
```

**Result**: The console prints `1 0 0`.

```js
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  console.log('Factor', e.scaleFactor);
});
scaler.dispatchEvent(new ScaleGestureEvent('scale', { scaleFactor: 1.2, focusX: 100, focusY: 200 }));
```

**Result**: The console prints `Factor 1.2`. `dispatchEvent()` only calls the listeners in JS.

## Corresponding Android API

There is no corresponding system API. When a callback of the detector arrives, the runtime puts the detector's readings at that moment into the event object.

## See also

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)
