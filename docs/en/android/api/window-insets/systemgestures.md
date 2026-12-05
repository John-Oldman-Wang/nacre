---
type: reference
native: "android.view.WindowInsets#getInsets"
---

# `WindowInsets`: `systemGestures` property

The read-only **`systemGestures`** property is how much of each of the window's four edges is taken by the areas the system uses to recognize its own gestures. With gesture navigation, swiping inward from the left or right edge goes back and swiping up from the bottom edge goes to the home screen; if a finger starts a swipe in one of these areas, the system may treat it as its own gesture.

## Value

An [`Insets`](../insets.md) whose four edges are in [dp](../units.md) and can be fractional.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- On a Pixel 6 (Android 17, gesture navigation), in the window of the lower half in split screen, the measured values are left 29.7, top 0, right 29.7, bottom 32.
- `WindowInsets` is a snapshot, and a value you have obtained doesn't change. When the insets change, the activity dispatches [`windowinsetschange`](../activity/windowinsetschange-event.md).

If the interface has something that is dragged starting from an edge (for example a slider dragged sideways), place it inside this area, and the user's finger won't start the swipe in the area of the system gestures.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const g = insets.systemGestures;
    console.log('gesture area', g.left, g.top, g.right, g.bottom);
  });
});
```

**Result**: It prints how many dp the system gesture area takes on each of the four edges.

## Corresponding Android API

`WindowInsets.getInsets(WindowInsets.Type.systemGestures())`. Java returns integer pixels; here the values are in dp.

## See also

- [`navigationBars`](navigationbars.md): the navigation bar
- [`BackEvent`](../back-event.md): the back gesture
