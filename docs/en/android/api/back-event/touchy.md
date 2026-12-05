---
type: reference
native: "androidx.activity.BackEventCompat#getTouchY"
---

# `BackEvent`: `touchY` property

The read-only **`touchY`** property is the y coordinate of the finger in the window during a back gesture, in [dp](../units.md).

## Value

A number (dp), or `null`.

- Read-only. Assigning to it throws `TypeError`.
- Measured from the top of the window.
- When the back button is pressed there is no finger, and it is `null`.
- On a Pixel 6 (Android 17, screen 411×914 dp), swiping inward with the finger at half the screen height, the `touchY` of `backstart` is 457.14 dp.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backstart', (ev) => {
    const height = activity.configuration.screenHeight;
    if (ev.touchY === null || height === null) return;
    console.log(ev.touchY < height / 2 ? 'Upper half of the screen' : 'Lower half of the screen');
  });
});
```

**Effect**: When swiping inward from the edge, the console prints whether the finger is in the upper or the lower half of the screen. When the back button is pressed, nothing is printed.

## Corresponding Android API

`BackEventCompat.getTouchY()`. Java gives pixels, which are converted to dp here. When `getSwipeEdge()` is `EDGE_NONE` (the back button is pressed), it is `null` here.

## See also

- [`touchX`](touchx.md)
- [`BackEvent`](../back-event.md)
- [Units](../units.md)
