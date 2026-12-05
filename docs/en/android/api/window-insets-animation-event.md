---
type: reference
native: android.view.WindowInsetsAnimation.Callback
status: partial
---

# `WindowInsetsAnimationEvent`

**`WindowInsetsAnimationEvent`** represents the beginning or the end of a window insets animation: the animation is about to start, has started, or has ended. It carries that animation, [`animation`](window-insets-animation-event/animation.md).

It is the event object of three events on the activity. The event for each frame while the animation runs is another class, [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md).

**Inheritance**: [`Event`](../../api/event.md) → `WindowInsetsAnimationEvent`

## Constructor

[`WindowInsetsAnimationEvent()`](window-insets-animation-event/constructor.md)

Creates an event object yourself, to dispatch with `dispatchEvent()` and simulate in a test. An event dispatched by the runtime always carries `animation`; when you create one without `animation`, it is `null`.

## Instance properties

It also inherits the properties of [`Event`](../../api/event.md).

| Property | Description |
| --- | --- |
| [`animation`](window-insets-animation-event/animation.md) <small>read-only</small> | This animation, a [`WindowInsetsAnimation`](window-insets-animation.md) |

The property is on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get it; read it directly.

## Which events are this class

| Object | Event |
| --- | --- |
| [`Activity`](activity.md) | [`windowinsetsanimationprepare`](activity/windowinsetsanimationprepare-event.md), [`windowinsetsanimationstart`](activity/windowinsetsanimationstart-event.md), [`windowinsetsanimationend`](activity/windowinsetsanimationend-event.md) |

These three events dispatched by the runtime can't be canceled: `cancelable` is `false` and `preventDefault()` has no effect. `target` is the activity.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    const animation = ev.animation;
    if (animation === null) return;
    console.log(animation.types.join(','), animation.duration, animation.upperBound?.bottom);
  });
});
```

**Result**: Put an input field on the activity and tap it to bring up the keyboard. On a Pixel 6 (Android 17, Gboard) the output is `ime`, `285` and about 346.29: the animation's type, its duration (milliseconds) and the keyboard's height (dp).

## Corresponding Android API

`onPrepare(animation)`, `onStart(animation, bounds)` and `onEnd(animation)` of `WindowInsetsAnimation.Callback`. In Java `animation` is a parameter of the callback; here it is a property of the event object; the `bounds` of `onStart` are on `animation.lowerBound` and `animation.upperBound`.

## See also

- [`WindowInsetsAnimation`](window-insets-animation.md): the animation the event carries
- [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md): the event for each frame
- [Move the UI with the keyboard](../guides/keyboard.md)
