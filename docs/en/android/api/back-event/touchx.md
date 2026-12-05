---
type: reference
native: "androidx.activity.BackEventCompat#getTouchX"
---

# `BackEvent`: `touchX` property

The read-only **`touchX`** property is the x coordinate of the finger in the window during a back gesture, in [dp](../units.md).

## Value

A number (dp), or `null`.

- Read-only. Assigning to it throws `TypeError`.
- Measured from the left of the window.
- When the back button is pressed there is no finger, and it is `null`.
- On a Pixel 6 (Android 17, screen 411×914 dp), swiping inward from the left edge, the `touchX` of `backstart`, at the moment the system recognizes the back gesture, is 41.14 dp; the `touchX` of every later `backprogress` is within the width of the screen.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backprogress', (ev) => {
    if (ev.touchX === null) return;
    console.log('Finger at', Math.round(ev.touchX), 'dp');
  });
});
```

**Effect**: When swiping inward from the left edge, the console prints the finger's x coordinate (dp) line after line.

## Corresponding Android API

`BackEventCompat.getTouchX()`. Java gives pixels, which are converted to dp here. When `getSwipeEdge()` is `EDGE_NONE` (the back button is pressed), it is `null` here.

## See also

- [`touchY`](touchy.md)
- [`BackEvent`](../back-event.md)
- [Units](../units.md)
