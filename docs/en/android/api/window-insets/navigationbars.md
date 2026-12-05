---
type: reference
native: "android.view.WindowInsets#getInsets"
---

# `WindowInsets`: `navigationBars` property

The read-only **`navigationBars`** property is how much of each of the window's four edges is taken by the navigation bar. The navigation bar is the strip on the bottom edge of the screen that the system uses for going back and going to the home screen: with gesture navigation it is a thin horizontal line, with three-button navigation it is three buttons.

## Value

An [`Insets`](../insets.md) whose four edges are in [dp](../units.md) and can be fractional.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- On a Pixel 6 (Android 17, display size at the factory setting, gesture navigation), the navigation bar is on the bottom edge in both portrait and landscape and takes 24 dp (63 pixels).
- In split screen, the window in the upper half isn't covered by the navigation bar, and its bottom is 0.
- `WindowInsets` is a snapshot, and a value you have obtained doesn't change. When the insets change, the activity dispatches [`windowinsetschange`](../activity/windowinsetschange-event.md).

If you only want to keep the content from being covered, use [`systemBars`](systembars.md): it counts the status bar and the navigation bar together.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bar = insets.navigationBars;
    console.log('navigation bar', bar.left, bar.top, bar.right, bar.bottom);
  });
});
```

**Result**: Starting in portrait on a Pixel 6 (gesture navigation), it prints `navigation bar 0 0 0 24`.

## Corresponding Android API

`WindowInsets.getInsets(WindowInsets.Type.navigationBars())`. Java returns integer pixels; here the values are in dp.

## See also

- [`systemBars`](systembars.md): the status bar and the navigation bar together
- [`systemGestures`](systemgestures.md): the areas the system uses to recognize gestures
