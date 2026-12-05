---
type: reference
native: "android.view.GestureDetector#onTouchEvent"
---

# `GestureDetector`: `view` property

The **`view`** property is the view the detector watches: once this view is put in an activity, the touches on it are handed to the detector.

## Value

A [`View`](../view.md), or `null`.

- Readable: yes.
- Writable: yes. It can be written at any time, including while the view is free.
- Default: `null`, which watches no view.
- Writing a view: the detector is attached to this view. Once the view is put in an activity, the detector starts working; when the view is taken out, the detector stops, and when it is put back, it continues.
- Writing another view: the detector moves from the old view to the new one. A detector watches only one view at a time.
- Writing `null` or `undefined`: the detector is taken off the view, and reading gives `null`.
- A view can have several detectors, for example a `GestureDetector` and a [`ScaleGestureDetector`](../scale-gesture-detector.md), each receiving the same touches.
- The view holds the detectors attached to it: once a detector is attached, you don't need to keep a reference to it separately.
- When the detector has listeners, after a finger is pressed on this view the whole gesture goes to this view and the parent views don't receive it. When the detector has no listeners at all, the view doesn't take the gesture because of it.

### Invalid values

Not a view (a plain object, a number): throws `TypeError: Failed to set the 'view' property on 'GestureDetector': the value is not of type 'View'.`, and the value doesn't change.

## Examples

```js
const first = new TextView();
const second = new TextView();
const detector = new GestureDetector();
detector.view = first;
detector.view = second;
console.log(detector.view === second);
detector.view = null;
console.log(detector.view);
```

**Result**: The console prints `true`, then `null`. The detector is attached to `first`, then moved to `second`, and finally taken off.

```js
const list = new LinearLayout();
list.orientation = 'vertical';
const detector = new GestureDetector();
detector.addEventListener('singletapup', (e) => {
  const touch = e.motionEvent;
  if (touch !== null) console.log('Tapped at a height of', touch.pointers[0].y.toFixed(0), 'dp');
});
detector.view = list;
```

**Effect**: After `list` is put in an activity, tapping anywhere on it (as long as no child view has taken the gesture) prints in the console how far below the top edge of `list` the tap was.

## Corresponding Android API

In Java you have to call `detector.onTouchEvent(event)` yourself in the view's `onTouchEvent()` or an `OnTouchListener` to hand each touch event to the detector. Here you write `detector.view = view`, and the runtime hands the touches to the detector.

## See also

- [`GestureDetector`](../gesture-detector.md#a-detector-is-attached-to-a-view)
- [`disallowsParentIntercept`](../view/disallowsparentintercept.md): keep a scrollable parent from taking the gesture
