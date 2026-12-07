---
type: reference
native: "androidx.activity.ComponentActivity#addOnMultiWindowModeChangedListener"
---

# `Activity`: `multiwindowmodechange` event

The **`multiwindowmodechange`** event is dispatched when the activity enters or leaves a multi-window mode, for example when the user drags the app into split screen or leaves split screen. In the listener, read [`activity.isInMultiWindowMode`](isinmultiwindowmode.md) to get the new state.

## Syntax

```
activity.addEventListener('multiwindowmodechange', (event) => { })
```

## Event object

A plain [`Event`](../event.md), which doesn't carry the new state. `target` is the activity. `cancelable` is `false` and `preventDefault()` has no effect.

## When it is dispatched

Dispatched after the system has put the activity into or taken it out of a multi-window mode; the callback runs a little after the thing happened.

- The activity is not recreated. The activity, its content, and the state in JS are all still there.
- Entering or leaving split screen also changes the activity's size, and the activity also dispatches [`configurationchange`](configurationchange-event.md) and [`windowinsetschange`](windowinsetschange-event.md). Lay out for the new size in those two events; this event only says that the mode changed.
- It is no longer dispatched after the activity is destroyed.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('multiwindowmodechange', () => {
    console.log('Split screen', activity.isInMultiWindowMode);
  });
});
```

**Effect**: When the user drags the app into split screen, it prints `Split screen true`; when they leave split screen, it prints `Split screen false`.

## Corresponding Android API

The activity's `onMultiWindowModeChanged(isInMultiWindowMode, newConfig)`, or AndroidX's `addOnMultiWindowModeChangedListener`. The Java callback carries the new state and configuration; this one doesn't, so read `activity.isInMultiWindowMode` and `activity.configuration` in the callback.

## See also

- [`isInMultiWindowMode`](isinmultiwindowmode.md)
- [`configurationchange`](configurationchange-event.md): the activity's size changed
- [Avoiding the system bars and the display cutout](../../guides/window-insets.md#in-split-screen)
