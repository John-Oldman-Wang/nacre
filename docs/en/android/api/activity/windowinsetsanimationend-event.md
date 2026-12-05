---
type: reference
native: "android.view.WindowInsetsAnimation.Callback#onEnd"
---

# `Activity`: `windowinsetsanimationend` event

The **`windowinsetsanimationend`** event is dispatched when an animation of the window insets ends.

The end of the animation doesn't mean the keyboard stopped at the end point of the animation: when the keyboard is dismissed with the back gesture and the gesture is abandoned halfway, this event is still dispatched, and the keyboard then springs back to its original height. So after receiving it, read [`activity.windowInsets`](windowinsets.md) once and lay out the interface according to the current value.

## Syntax

```
activity.addEventListener('windowinsetsanimationend', (event) => { })
```

## Event object

[`WindowInsetsAnimationEvent`](../window-insets-animation-event.md), which has one read-only field in addition to `type` and `target`:

**[`animation`](../window-insets-animation-event/animation.md)**

The animation that ended, the same object the earlier events of this animation carried. At this point its [`fraction`](../window-insets-animation/fraction.md) is 1.

It carries the bounds even if you listen only to this one event: [`lowerBound`](../window-insets-animation/lowerbound.md) and [`upperBound`](../window-insets-animation/upperbound.md) have values.

- `target` is the activity.
- Can't be canceled: `cancelable` is `false`.

## When it is dispatched

- Dispatched immediately.
- After the last frame's [`windowinsetsanimationprogress`](windowinsetsanimationprogress-event.md).
- Dismissing the keyboard with the back gesture and abandoning it halfway: still dispatched, with `fraction` also 1. It is followed directly by one [`windowinsetschange`](windowinsetschange-event.md), where `ime` is back to the keyboard's height (the keyboard springs back without an animation). This was tried by hand on a Pixel 6 (Android 17, Gboard).
- Not dispatched after the activity is destroyed.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationend', (ev) => {
    const insets = activity.windowInsets;
    if (insets === null || ev.animation === null) return;
    console.log(ev.animation.fraction, insets.ime.bottom > 0 ? 'Keyboard is up' : 'Keyboard is hidden');
  });
});
```

**Result**: Put an input in the activity and tap it to bring up the keyboard; when the animation ends it prints `1 Keyboard is up`; dismiss the keyboard and it prints `1 Keyboard is hidden`.

## Corresponding Android API

`WindowInsetsAnimation.Callback.onEnd(WindowInsetsAnimation animation)`.

## See also

- [`windowinsetsanimationprepare`](windowinsetsanimationprepare-event.md): the beginning of an animation
- [`windowInsets`](windowinsets.md): the insets after the animation ended
- [`WindowInsetsAnimation`](../window-insets-animation.md)
