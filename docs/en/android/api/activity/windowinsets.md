---
type: reference
native: "android.view.View#getRootWindowInsets"
---

# `Activity`: `windowInsets` property

The read-only **`windowInsets`** property is the **window insets** of the activity's window right now: how much of each of the four edges of the window is taken up by system things such as the status bar, the navigation bar, the camera cutout, and the soft keyboard.

By default the activity's content fills the whole window, including under the status bar and navigation bar. To keep the content from being covered, add padding to a view according to the values here.

## Value

A [`WindowInsets`](../window-insets.md), or `null`. Each of the seven kinds of insets is an [`Insets`](../insets.md), in [dp](../units.md), which can be fractional.

- Readable: yes. Each read is a fresh snapshot: two reads are not the same object, with the same values. If the system's insets change after you get one, the one you hold doesn't follow.
- Writable: no. Assigning to it throws `TypeError`.
- It is `null` in the `activitycreate` event of `application`: at that point the activity was just created, its window isn't attached to the screen yet, and the system hasn't dispatched any insets. After the window is attached, [`windowinsetschange`](windowinsetschange-event.md) is dispatched once on the activity, and from then on there is a value.
- When it changes, [`windowinsetschange`](windowinsetschange-event.md) is dispatched on the activity; read it again to get the new value.
- During the keyboard's appearing and disappearing animation, what you read from `windowinsetschange` on is already the value at the end of the animation. The value for each frame is in the [`windowinsetsanimationprogress`](windowinsetsanimationprogress-event.md) event.
- After the activity is destroyed it is `null`.

Measured on a Pixel 6 (Android 17, display size at the factory setting) in portrait with the keyboard hidden:

- The left, top, right, and bottom of `systemBars` are 0, about 48.76, 0, and 24 dp (the status bar at the top, the gesture navigation bar at the bottom).
- `displayCutout`'s `top` is about 48.76 dp, as tall as the status bar.
- `ime`'s `bottom` is 0. After the keyboard appears it is 346.29 dp.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  console.log('When created', activity.windowInsets);
  const root = new LinearLayout();
  activity.contentView = root;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
    console.log('Insets', insets.systemBars.top, insets.systemBars.bottom);
  });
});
```

**Result**: It first prints `When created null`; after the window is attached to the screen it prints a line of insets, which in portrait on a Pixel 6 is about 48.76 and 24. The content of the root view starts below the status bar and ends above the gesture navigation bar.

## Corresponding Android API

`View.getRootWindowInsets()`, asked on the outermost view of the activity. The `WindowInsets` Java returns has to be read one kind at a time by `WindowInsets.Type` (`getInsets(WindowInsets.Type.systemBars())`); here the seven kinds have already been read and are properties of `WindowInsets`. Java uses integer pixels; here they are converted to dp. Java returns `null` before the window is attached, and so does this.

## See also

- [`windowinsetschange`](windowinsetschange-event.md): the insets changed
- [`WindowInsets`](../window-insets.md): what each of the seven kinds of insets is
- [`softInputAdjust`](softinputadjust.md): whether the system pushes the window when the keyboard appears
- [Avoid the system bars and display cutout](../../guides/window-insets.md)
