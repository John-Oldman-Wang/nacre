---
type: reference
native: "android.view.ViewConfiguration#get"
---

# `Activity`: `viewConfiguration` property

The read-only **`viewConfiguration`** property holds the thresholds this activity uses to judge touch gestures: the distances and velocities such as how far a finger has to move to count as a pan and how fast it has to be moving when lifted to count as a fling. Distances and velocities are converted by the activity's screen density, so they are read from the activity.

## Value

A [`ViewConfiguration`](../view-configuration.md). Distances are in [dp](../units.md) and velocities in dp per second.

- Readable: yes. Each read returns a new, frozen snapshot: two reads don't return the same object. The fields of the snapshot are read-only, and assigning to them throws `TypeError`.
- Writable: no. Assigning to it throws `TypeError`.
- It can still be read after the activity is destroyed. You get the values as they were when it was destroyed, and each read is still a new snapshot.
- There is no event when the values change. Read it when you need it; don't read it once and keep it.
- Time limits (how long a press counts as a long press, how far apart two taps can be to count as a double tap) aren't here. They are static properties on the class, such as [`ViewConfiguration.longPressTimeout`](../view-configuration/longpresstimeout.md).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const config = e.activity.viewConfiguration;
  console.log(config.touchSlop, config.maximumFlingVelocity, config === e.activity.viewConfiguration);
});
```

**Result**: On a Pixel 6 (Android 17) it prints `8 8000 false`: a finger that moves more than 8 dp counts as a pan, a fling can be at most 8000 dp/s, and two reads don't return the same object.

## Corresponding Android API

`ViewConfiguration.get(context)`, where `context` is this activity. Java's `getScaled…()` methods return pixels; here each read is a new snapshot whose fields are in dp and dp/s, with the `getScaled` prefix removed.

## See also

- [`ViewConfiguration`](../view-configuration.md)
- [Responding to touch and gestures](../../guides/touch.md#using-the-systems-thresholds)
