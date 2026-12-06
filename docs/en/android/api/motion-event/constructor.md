---
type: reference
native: "android.view.MotionEvent#obtain"
---

# `MotionEvent()` constructor

The **`MotionEvent()`** constructor creates a [`MotionEvent`](../motion-event.md).

The runtime creates it itself when the system dispatches a touch event. App code uses it to make up touch data to hand to the [`addMovement()`](../velocity-tracker/addmovement.md) of a [`VelocityTracker`](../velocity-tracker.md), or to dispatch with [`dispatchEvent()`](../../../api/event-target/dispatchevent.md) to try out listeners.

## Syntax

```
new MotionEvent(type)
new MotionEvent(type, { pointers, actionIndex, downTime, eventTime, history, cancelable })
```

### Parameters

**`type`**

The event name, a string. An event handed to `addMovement()` can only be `'touchstart'`, `'touchmove'`, `'touchend'` or `'touchcancel'`; if it is only used for dispatching, any name will do.

**`options.pointers`**

Optional. Corresponds to [`pointers`](pointers.md): the fingers on the screen, an array in which each item is a finger. If omitted, it is `[]`. Each finger needs `x` and `y` (dp), while the other fields can be left out; the constructor validates each item and normalizes it into a frozen object with defaults filled:

| Field | When omitted |
| --- | --- |
| `id` | The finger's index in the array |
| `screenX`, `screenY` | `0` |
| `pressure` | `1` |
| `size`, `touchMajor`, `touchMinor`, `toolMajor`, `toolMinor`, `orientation` | `0` |
| `toolType` | `'finger'` |

**`options.actionIndex`**

Optional. Corresponds to [`actionIndex`](actionindex.md): the index in `pointers` of the finger that has just been pressed down or just lifted, an integer, or `null`. Converted with `Number()` and then truncated: `'1'` gives `1`. If omitted, it is `null`.

**`options.downTime`**, **`options.eventTime`**

Optional. Correspond to [`downTime`](downtime.md) and [`eventTime`](eventtime.md): the time the first finger was pressed down and the time of this event, in milliseconds, on the same clock as `performance.now()`. Converted with `Number()`. If omitted, it is `0`.

**`options.history`**

Optional. Corresponds to [`history`](history.md): the samples accumulated before this event, an array in which each item is `{ eventTime, pointers }`, earliest first. If omitted, it is `[]`. Each sample must have the same number of pointers as `pointers`, and is likewise validated, filled with defaults, and frozen at construction.

**`options.cancelable`**

Optional boolean. The default is `false`.

### Return value

A new `MotionEvent`. `pointers` and `history` are frozen arrays.

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'MotionEvent': 1 argument required, but only 0 present.`
- `downTime`, `eventTime` or `actionIndex` can't be converted to a finite number, for example `MotionEvent: init.downTime must be a finite number, got "abc"`.
- `pointers` or `history` isn't an array, or an item inside isn't an object / is missing required fields / has a wrong field type, for example `MotionEvent: init.pointers must be an array, got 5`.
- Called as a function, without `new`.

**`RangeError`**

- A finger's `id` is outside 0 to 31 or repeated, or a sample in `history` has a different number of pointers than `pointers`.

## Examples

```js
const tracker = new VelocityTracker();
const start = performance.now();
tracker.addMovement(new MotionEvent('touchstart', {
  pointers: [{ x: 100, y: 300 }],
  actionIndex: 0,
  downTime: start,
  eventTime: start,
}));
for (let i = 1; i <= 5; i++) {
  tracker.addMovement(new MotionEvent('touchmove', {
    pointers: [{ x: 100 + i * 10, y: 300 }],
    downTime: start,
    eventTime: start + i * 10,
  }));
}
const v = tracker.getVelocity();
if (v !== null) console.log(Math.round(v.x), Math.round(v.y));
```

**Result**: The console prints `1000 0`: the finger moves 10 dp to the right every 10 milliseconds, which is 1000 dp per second.

```js
const label = new TextView();
label.addEventListener('touchstart', (e) => {
  console.log(e.pointers[0].x);
});
label.dispatchEvent(new MotionEvent('touchstart', { pointers: [{ x: 12, y: 8 }], actionIndex: 0 }));
```

**Result**: The console prints `12`. `dispatchEvent()` only calls the listeners in JS; the system doesn't think a finger was pressed down.

## Corresponding Android API

`MotionEvent.obtain(downTime, eventTime, action, pointerCount, pointerProperties, pointerCoords, …)`. In JS the event name replaces `action`, a finger's id, tool and coordinates are written in the same object, and coordinates are in dp; historical samples are written in `history`, and there is no `addBatch()`.

## See also

- [`VelocityTracker`: `addMovement()`](../velocity-tracker/addmovement.md): hand a made-up event to it to compute velocity
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)
