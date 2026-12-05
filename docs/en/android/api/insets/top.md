---
type: reference
native: "android.graphics.Insets#top"
---

# `Insets`: `top` property

The read-only **`top`** property is how much the top side takes up toward the inside, in [dp](../units.md).

## Value

A number, which can be fractional.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- The values in window insets are always finite numbers that are not less than 0.
- `Insets` is a snapshot; this value doesn't change after you get it.
- On a Pixel 6 (Android 17, display size at the factory setting) in portrait, the top of [`systemBars`](../window-insets/systembars.md) is about 48.76 (128 pixels), the height of the status bar.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  activity.contentView = root;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
  });
});
```

**Effect**: The content of `root` starts below the status bar.

## Corresponding Android API

The `top` field of `android.graphics.Insets`. Java uses integer pixels; here it is dp.

## See also

- [`Insets`](../insets.md)
- [`WindowInsets`](../window-insets.md)
