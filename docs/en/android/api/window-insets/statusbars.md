---
type: reference
native: "android.view.WindowInsets#getInsets"
---

# `WindowInsets`: `statusBars` property

The read-only **`statusBars`** property is how much of each of the window's four edges is taken by the status bar. The status bar is the strip at the top of the screen that shows the time, the battery level and notification icons.

## Value

An [`Insets`](../insets.md) whose four edges are in [dp](../units.md) and can be fractional.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- When the status bar is at the top of the window, only `top` is greater than 0.
- On a Pixel 6 (Android 17, display size at the factory setting) in portrait, `top` is about 48.76 dp (128 pixels).
- In split screen, the window in the lower half isn't covered by the status bar, and its `top` is 0.
- `WindowInsets` is a snapshot, and a value you have obtained doesn't change. When the insets change, the activity dispatches [`windowinsetschange`](../activity/windowinsetschange-event.md).

If you only want to keep the content from being covered, use [`systemBars`](systembars.md): it counts the status bar and the navigation bar together.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    console.log('status bar height', insets.statusBars.top);
  });
});
```

**Result**: Starting in portrait on a Pixel 6, it prints `status bar height` and about 48.76.

## Corresponding Android API

`WindowInsets.getInsets(WindowInsets.Type.statusBars())`. Java returns integer pixels; here the values are in dp.

## See also

- [`systemBars`](systembars.md): the status bar and the navigation bar together
- [Avoiding the system bars and the display cutout](../../guides/window-insets.md)
