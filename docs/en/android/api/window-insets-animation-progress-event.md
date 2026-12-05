---
type: reference
native: android.view.WindowInsetsAnimation.Callback
status: partial
---

# `WindowInsetsAnimationProgressEvent`

**`WindowInsetsAnimationProgressEvent`** represents one frame while a window insets animation runs. It carries the insets of this frame, [`windowInsets`](window-insets-animation-progress-event/windowinsets.md), and the animations in progress in this frame, [`animations`](window-insets-animation-progress-event/animations.md).

It is the event object of the [`windowinsetsanimationprogress`](activity/windowinsetsanimationprogress-event.md) event on the activity. The events for the start and the end of the animation are another class, [`WindowInsetsAnimationEvent`](window-insets-animation-event.md).

**Inheritance**: [`Event`](../../api/event.md) → `WindowInsetsAnimationProgressEvent`

## Constructor

[`WindowInsetsAnimationProgressEvent()`](window-insets-animation-progress-event/constructor.md)

Creates an event object yourself, to dispatch with `dispatchEvent()` and simulate a frame in a test. An event dispatched by the runtime always carries `windowInsets`; when you create one without it, it is `null`.

## Instance properties

It also inherits the properties of [`Event`](../../api/event.md).

| Property | Description |
| --- | --- |
| [`windowInsets`](window-insets-animation-progress-event/windowinsets.md) <small>read-only</small> | The insets of this frame, a [`WindowInsets`](window-insets.md) |
| [`animations`](window-insets-animation-progress-event/animations.md) <small>read-only</small> | The animations in progress in this frame, a frozen array |

The properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them; read them one by one.

## Which events are this class

| Object | Event |
| --- | --- |
| [`Activity`](activity.md) | [`windowinsetsanimationprogress`](activity/windowinsetsanimationprogress-event.md) |

This event dispatched by the runtime can't be canceled: `cancelable` is `false` and `preventDefault()` has no effect. `target` is the activity.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    if (ev.windowInsets === null) return;
    console.log(ev.windowInsets.ime.bottom, ev.animations.length);
  });
});
```

**Result**: Put an input field on the activity and tap it to bring up the keyboard. One line is printed per frame: the height the keyboard takes in this frame (dp) and the number of animations in progress. On a Pixel 6 (Android 17, Gboard) one pop-up prints 26 lines, and the first number grows frame by frame from 0 to about 346.3.

## Corresponding Android API

`WindowInsetsAnimation.Callback.onProgress(insets, runningAnimations)`. The two Java parameters are the properties `windowInsets` and `animations` of the event object here. Java requires this callback to return the insets; here there is no return value: what the system receives is still the original insets.

## See also

- [`windowinsetsanimationprogress`](activity/windowinsetsanimationprogress-event.md)
- [`WindowInsetsAnimation`](window-insets-animation.md)
- [`WindowInsets`](window-insets.md)
- [Move the UI with the keyboard](../guides/keyboard.md)
