---
type: reference
native: "android.view.MotionEvent#getDownTime"
---

# `MotionEvent`: `downTime` property

The read-only **`downTime`** property is the time the first finger was pressed down in this gesture, in milliseconds, on the same clock as `performance.now()`.

## Value

A number.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Every event of the same gesture (from the first finger being pressed down to the last finger lifting or `touchcancel`) has the same `downTime`.
- In the `touchstart` of the first finger, `downTime` equals [`eventTime`](eventtime.md).
- It is on the same clock as `performance.now()`, so they can be subtracted directly to work out how long it has been since the press.
- It is accurate to the millisecond and may have a fractional part.
- When created with [`new MotionEvent()`](constructor.md) without it, it is `0`.

Measured on a Pixel 6 (Android 17): when the acceptance script sent the tap request, `performance.now()` was 59248, the `downTime` read was 62680, and it was 62688 when JS received the event.

## Examples

```js
const button = new TextView();
button.text = 'Hold me';
button.addEventListener('touchend', (e) => {
  console.log('Pressed for', Math.round(e.eventTime - e.downTime), 'ms');
  console.log('Reached here', Math.round(performance.now() - e.eventTime), 'ms after the lift');
});
```

**Effect**: After `button` is put in an activity, pressing and lifting prints in the console how long it was pressed and how long after the lift the callback ran.

## Corresponding Android API

`MotionEvent.getDownTime()`. Java's time is on the clock of `SystemClock.uptimeMillis()`; here it is converted to the clock of `performance.now()`.

## See also

- [`eventTime`](eventtime.md)
- [`performance`](../../../api/performance.md)
