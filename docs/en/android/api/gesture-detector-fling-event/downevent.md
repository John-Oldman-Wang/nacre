---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onFling"
---

# `GestureDetectorFlingEvent`: `downEvent` property

The read-only **`downEvent`** property is the touch event at the moment the finger was pressed down, when this fling began.

## Value

A [`MotionEvent`](../motion-event.md), or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Its `type` is `'touchstart'`, and its position is where the press happened, relative to the view the detector is on, in dp.
- It is `null` when the system has no event for the moment of the press.
- When created with [`new GestureDetectorFlingEvent()`](constructor.md) without it, it is `null`.

## Examples

```js
const area = new FrameLayout();
const detector = new GestureDetector();
detector.addEventListener('fling', (e) => {
  const down = e.downEvent;
  const up = e.motionEvent;
  if (down === null || up === null) return;
  console.log('From press to lift took', Math.round(up.eventTime - down.eventTime), 'ms');
});
detector.view = area;
```

**Effect**: After `area` is put in an activity, a quick swipe prints in the console how many milliseconds it took from press to lift.

## Corresponding Android API

`e1` of `GestureDetector.OnGestureListener.onFling(e1, e2, velocityX, velocityY)`.

## See also

- [`GestureDetectorEvent`: `motionEvent`](../gesture-detector-event/motionevent.md): the touch event of the lift
