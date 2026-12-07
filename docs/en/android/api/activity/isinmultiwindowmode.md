---
type: reference
native: "android.app.Activity#isInMultiWindowMode"
---

# `Activity`: `isInMultiWindowMode` property

The **`isInMultiWindowMode`** read-only property says whether the activity is in a multi-window mode. The most common multi-window mode is split screen: two apps each take a part of the screen, one above the other (or side by side).

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- `true`: the activity is in a multi-window mode such as split screen and takes only a part of the screen.
- `false`: the activity is shown full screen.
- The system changes it. When it changes, the activity dispatches [`multiwindowmodechange`](multiwindowmodechange-event.md).
- Entering or leaving split screen also changes the activity's size: the activity also dispatches [`configurationchange`](configurationchange-event.md) (`screenWidth` and `screenHeight` in [`configuration`](configuration.md) changed) and [`windowinsetschange`](windowinsetschange-event.md).
- After the activity is destroyed it reads the value at the moment of destruction.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  console.log(activity.isInMultiWindowMode);
  activity.addEventListener('multiwindowmodechange', () => {
    console.log(activity.isInMultiWindowMode ? 'Split screen' : 'Back to full screen');
  });
});
```

**Effect**

- When the app opens full screen, the console prints `false`.
- When the user drags the app into split screen, it prints `Split screen`; when they leave split screen, it prints `Back to full screen`.

## Corresponding Android API

`Activity.isInMultiWindowMode()`, turned into a read-only property.

## See also

- [`multiwindowmodechange`](multiwindowmodechange-event.md): dispatched when entering or leaving a multi-window mode
- [Avoiding the system bars and the display cutout](../../guides/window-insets.md#in-split-screen): how the window insets change in split screen
