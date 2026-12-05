---
type: reference
native: "android.content.res.Configuration#screenWidthDp"
---

# `Configuration`: `screenWidth` property

The read-only **`screenWidth`** property is the width the activity can use, in [dp](../units.md).

## Value

An integer (dp), or `null` (the system doesn't give one).

- Read-only. Assigning to it throws `TypeError`.
- It is the width the activity can use, not necessarily the whole screen: in split screen it is the width of the part the activity is in.
- After the screen rotates, width and height swap, and they also change in split screen and after dragging the divider. When it changes, [`configurationchange`](../activity/configurationchange-event.md) is dispatched on the activity, and you get the new value only by reading [`activity.configuration`](../activity/configuration.md) again.
- On a Pixel 6 (Android 17) it is 411 dp in portrait full screen; in split screen, in the top or bottom half, it is also 411 dp.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const width = e.activity.configuration.screenWidth;
  if (width === null) return;
  const columns = width >= 600 ? 3 : 2;
  console.log('Put', columns, 'in each row');
});
```

**Effect**: On a Pixel 6 held in portrait, it prints `Put 2 in each row`.

## Corresponding Android API

`Configuration.screenWidthDp`. `SCREEN_WIDTH_DP_UNDEFINED` is written `null`.

## See also

- [`screenHeight`](screenheight.md), [`smallestScreenWidth`](smallestscreenwidth.md)
- [`Configuration`](../configuration.md)
- [Units](../units.md)
