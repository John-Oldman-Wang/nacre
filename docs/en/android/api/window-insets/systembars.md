---
type: reference
native: "android.view.WindowInsets#getInsets"
---

# `WindowInsets`: `systemBars` property

The read-only **`systemBars`** property is how much of each of the window's four edges is taken by the system bars. The system bars are the status bar, the navigation bar and the caption bar together.

## Value

An [`Insets`](../insets.md) whose four edges are in [dp](../units.md) and can be fractional.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Each edge takes the largest amount that the status bar, the navigation bar and the caption bar occupy on that edge: the top equals the larger of the tops of [`statusBars`](statusbars.md) and [`navigationBars`](navigationbars.md), and likewise for the bottom.
- It doesn't include the camera cutout. The edges the cutout takes are in [`displayCutout`](displaycutout.md).
- `WindowInsets` is a snapshot, and a value you have obtained doesn't change. When the insets change, the activity dispatches [`windowinsetschange`](../activity/windowinsetschange-event.md); read [`activity.windowInsets`](../activity/windowinsets.md) again.

Values measured on a Pixel 6 (Android 17, display size at the factory setting, gesture navigation):

| State | Left, top, right, bottom (dp) |
| --- | --- |
| Portrait, full screen | 0, about 48.76, 0, 24 |
| Landscape, full screen | 0, about 28.19, 0, 24 |
| Split screen, upper half | 0, about 48.76, 0, 0 |
| Split screen, lower half | 0, 0, 0, 24 |

- In landscape the status bar is shorter, and the gesture navigation bar is still on the bottom edge.
- In split screen the status bar covers only the upper window and the gesture navigation bar covers only the lower one; the other edge is 0.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
  });
});
```

**Effect**: The content of `root` starts below the status bar and ends above the navigation bar. When the insets change after a rotation or a split screen, the padding is set again.

## Corresponding Android API

`WindowInsets.getInsets(WindowInsets.Type.systemBars())`. Java returns integer pixels; here the values are in dp.

## See also

- [`displayCutout`](displaycutout.md): in landscape you also need to avoid the camera cutout
- [Avoiding the system bars and the display cutout](../../guides/window-insets.md)
