---
type: reference
native: "android.content.res.Configuration#screenHeightDp"
---

# `Configuration`: `screenHeight` property

The read-only **`screenHeight`** property is the height the activity can use, in [dp](../units.md).

## Value

An integer (dp), or `null` (the system doesn't give one).

- Read-only. Assigning to it throws `TypeError`.
- It is the height the activity can use, not necessarily the whole screen: in split screen it is the height of the part the activity is in.
- When it changes, [`configurationchange`](../activity/configurationchange-event.md) is dispatched on the activity, and you get the new value only by reading [`activity.configuration`](../activity/configuration.md) again.
- On a Pixel 6 (Android 17) it is 914 dp in portrait full screen; in split screen, in the top or bottom half, it is 452 dp, and after dragging the divider down, the bottom half is 313 dp.
- In portrait it is larger than [`screenWidth`](screenwidth.md).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const c = e.activity.configuration;
  if (c.screenWidth === null || c.screenHeight === null) return;
  console.log('Aspect ratio', (c.screenHeight / c.screenWidth).toFixed(2));
});
```

**Effect**: On a Pixel 6 in portrait full screen, it prints `Aspect ratio 2.22`.

## Corresponding Android API

`Configuration.screenHeightDp`. `SCREEN_HEIGHT_DP_UNDEFINED` is written `null`.

## See also

- [`screenWidth`](screenwidth.md)
- [`Configuration`](../configuration.md)
- [Units](../units.md)
