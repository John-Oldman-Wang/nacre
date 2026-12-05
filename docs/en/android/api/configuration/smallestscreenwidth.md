---
type: reference
native: "android.content.res.Configuration#smallestScreenWidthDp"
---

# `Configuration`: `smallestScreenWidth` property

The read-only **`smallestScreenWidth`** property is the smaller of the widths available to the activity in portrait and in landscape, in [dp](../units.md). It doesn't change when the screen rotates, which makes it suitable for telling a phone from a larger screen.

## Value

An integer (dp), or `null` (the system doesn't give one).

- Read-only. Assigning to it throws `TypeError`.
- In portrait it equals [`screenWidth`](screenwidth.md).
- On a Pixel 6 (Android 17) it is 411 dp.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const smallest = e.activity.configuration.smallestScreenWidth;
  console.log(smallest !== null && smallest >= 600 ? 'large screen' : 'phone');
});
```

**Effect**: On a Pixel 6 it prints `phone`.

## Corresponding Android API

`Configuration.smallestScreenWidthDp`. `SMALLEST_SCREEN_WIDTH_DP_UNDEFINED` is written as `null`.

## See also

- [`screenWidth`](screenwidth.md)
- [`Configuration`](../configuration.md)
