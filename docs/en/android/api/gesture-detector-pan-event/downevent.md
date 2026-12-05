---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onScroll"
---

# `GestureDetectorPanEvent`: `downEvent` property

The read-only **`downEvent`** property is the touch event at the moment the finger was pressed down, when this pan began.

## Value

A [`MotionEvent`](../motion-event.md), or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Its `type` is `'touchstart'`, and its position is where the press happened, relative to the view the detector is on, in dp. Measured on a Pixel 6 (Android 17), its position is the same as that of the `touchstart` on the view.
- It is `null` when the system has no event for the moment of the press.
- When created with [`new GestureDetectorPanEvent()`](constructor.md) without it, it is `null`.

## Examples

```js
const area = new FrameLayout();
const detector = new GestureDetector();
detector.addEventListener('pan', (e) => {
  const down = e.downEvent;
  const now = e.motionEvent;
  if (down === null || now === null) return;
  const dx = now.pointers[0].x - down.pointers[0].x;
  const dy = now.pointers[0].y - down.pointers[0].y;
  console.log('Moved from the press by', Math.hypot(dx, dy).toFixed(1), 'dp');
});
detector.view = area;
```

**Effect**: After `area` is put in an activity, while a finger is dragging, the console prints how far the finger is from the position of the press.

## Corresponding Android API

`e1` of `GestureDetector.OnGestureListener.onScroll(e1, e2, distanceX, distanceY)`. In Java it is nullable; here it is `null` when there isn't one.

## See also

- [`GestureDetectorEvent`: `motionEvent`](../gesture-detector-event/motionevent.md): the touch event of this move
- [`deltaX`](deltax.md)
