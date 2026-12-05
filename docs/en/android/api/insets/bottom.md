---
type: reference
native: "android.graphics.Insets#bottom"
---

# `Insets`: `bottom` property

The read-only **`bottom`** property is how much the bottom side takes up toward the inside, in [dp](../units.md).

## Value

A number, which can be fractional.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- The values in window insets are always finite numbers that are not less than 0.
- `Insets` is a snapshot; this value doesn't change after you get it.
- On a Pixel 6 (Android 17, gesture navigation) in portrait, the bottom of [`systemBars`](../window-insets/systembars.md) is 24 (63 pixels), the height of the gesture navigation bar.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  activity.contentView = root;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingBottom = insets.systemBars.bottom;
  });
});
```

**Effect**: The content of `root` ends above the navigation bar.

## Corresponding Android API

The `bottom` field of `android.graphics.Insets`. Java uses integer pixels; here it is dp.

## See also

- [`Insets`](../insets.md)
- [`WindowInsets`](../window-insets.md)
