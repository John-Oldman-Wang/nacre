---
type: reference
native: "android.view.VelocityTracker#addMovement"
---

# `VelocityTracker`: `addMovement()` method

The **`addMovement()`** method records a touch event. Velocity is computed from the events recorded.

## Syntax

```
addMovement(event)
```

### Parameters

**`event`**

A [`MotionEvent`](../motion-event.md): one received by a view's touch event listener, or one you made yourself with [`new MotionEvent()`](../motion-event/constructor.md). Requirements:

- `type` is one of `'touchstart'`, `'touchmove'`, `'touchend'` and `'touchcancel'`.
- `pointers` has at least one finger, and each finger's `x` and `y` are finite numbers (dp).
- A finger's `id` is between 0 and 31 and isn't repeated. For a finger without an `id`, its index in the array is used.
- A `touchstart` or `touchend` with two or more fingers needs an `actionIndex` saying which finger was pressed down or lifted, and it must be within the range of `pointers`. With only one finger it can be omitted.
- Each sample in `history` has the same number of fingers as `pointers`.

Touch events received by views all meet these requirements, so just hand them over.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- No argument passed: `Failed to execute 'addMovement': 1 argument required, but only 0 present.`
- Not a `MotionEvent`, for example a plain object: `addMovement: expected a MotionEvent, got Object`.
- The event name isn't one of the four touch events, for example `'click'`: `addMovement: the event type must be touchstart, touchmove, touchend or touchcancel, got "click"`.
- No fingers: `addMovement: the MotionEvent has no pointers`.
- A `touchstart` or `touchend` with two or more fingers has no `actionIndex`: `addMovement: a touchstart with 2 pointers needs an actionIndex`.
- A field of a finger can't be converted to a finite number, for example `addMovement: pointers[0].x: expected a finite number, got "abc"`. A number in a string is converted as usual: `x: '5'` gives 5.
- A finger's `toolType` isn't recognized: `addMovement: pointers[0].toolType has no value "pen"; expected one of: unknown / finger / stylus / mouse / eraser`.
- The `pointers` of a sample in `history` isn't an array, or its `eventTime` can't be converted to a finite number.

**`RangeError`**

- `actionIndex` is outside the number of fingers: `addMovement: actionIndex 1 is out of range for 1 pointer(s)`.
- A finger's `id` isn't between 0 and 31: `addMovement: pointers[0].id must be between 0 and 31, got 32`.
- Two fingers have the same `id`: `addMovement: pointers[1].id 1 is used by another pointer`.
- A sample in `history` has the wrong number of fingers: `addMovement: history[0] has 2 pointer(s), but the event has 1`.

After a throw, the event isn't recorded and the data recorded before doesn't change.

## Description

- A `touchstart` of the first finger being pressed down (only one finger in `pointers`) makes it forget all the data recorded before and start computing afresh from this moment.
- The samples in the event's [`history`](../motion-event/history.md) are included too: handing over only the last event, with the earlier positions in `history`, gives the same velocity. Measured on a Pixel 6 (Android 17): four samples of 20 dp downward every 10 milliseconds, put in `history` with only one event handed over, gave about 2000 dp/s.
- Coordinates are computed in dp, so velocity is in dp/s.
- The `touchend` of the lift also needs to be handed to it: the position at the moment of release is included. After handing over `touchend` you can still read the velocity.

## Examples

```js
const strip = new TextView();
strip.text = 'Swipe';
const tracker = new VelocityTracker();
strip.addEventListener('touchstart', (e) => tracker.addMovement(e));
strip.addEventListener('touchmove', (e) => tracker.addMovement(e));
strip.addEventListener('touchend', (e) => {
  tracker.addMovement(e);
  const v = tracker.getVelocity();
  if (v !== null) console.log(Math.round(v.x), Math.round(v.y));
});
```

**Effect**: After `strip` is put in an activity, swiping a finger to the right and lifting prints the velocity at release in the console, and the first number is positive. On a Pixel 6 (Android 17), sliding across 300 pixels in 305 milliseconds read about 381 dp/s.

```js
try {
  new VelocityTracker().addMovement(new MotionEvent('touchmove'));
} catch (err) {
  console.log(String(err));
}
```

**Result**: The console prints `TypeError: addMovement: the MotionEvent has no pointers`.

## Corresponding Android API

`VelocityTracker.addMovement(MotionEvent)`. Here it also accepts events made by JS itself, with coordinates in dp.

## See also

- [`getVelocity()`](getvelocity.md)
- [`MotionEvent()`](../motion-event/constructor.md): make touch events yourself
