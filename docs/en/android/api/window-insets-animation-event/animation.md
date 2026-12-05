---
type: reference
native: "android.view.WindowInsetsAnimation.Callback#onStart"
---

# `WindowInsetsAnimationEvent`: `animation` property

The read-only **`animation`** property is the window insets animation this event is about.

## Value

A [`WindowInsetsAnimation`](../window-insets-animation.md), or `null`.

- Read-only. Assigning to it throws `TypeError`.
- An event dispatched by the runtime always carries it; it is never `null`. When created with [`new`](constructor.md) without one, it is `null`.
- The `windowinsetsanimationprepare`, `windowinsetsanimationstart` and `windowinsetsanimationend` of the same animation, and the [`animations`](../window-insets-animation-progress-event/animations.md) of every frame in between, give the same object, so you can compare with `===`, and use it as a key of a `Map` or `Set`.
- Its `fraction`, `interpolatedFraction` and `alpha` are updated to the values of that moment before each event is dispatched. To keep the values of a certain moment, copy the numbers out; don't keep only the object.
- In `windowinsetsanimationprepare` its [`lowerBound`](../window-insets-animation/lowerbound.md) and [`upperBound`](../window-insets-animation/upperbound.md) are `null`; they have values from `windowinsetsanimationstart` on.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @type {WindowInsetsAnimation | null} */
  let current = null;
  activity.addEventListener('windowinsetsanimationprepare', (ev) => {
    current = ev.animation;
  });
  activity.addEventListener('windowinsetsanimationend', (ev) => {
    console.log('same animation', ev.animation === current);
  });
});
```

**Result**: Put an input field on the activity and tap it to bring up the keyboard. When the animation ends, it prints `same animation true`.

## Corresponding Android API

The `animation` parameter of `onPrepare(animation)`, `onStart(animation, bounds)` and `onEnd(animation)` of `WindowInsetsAnimation.Callback`. The `bounds` of `onStart` aren't on the event; they are on this object's `lowerBound` and `upperBound`.

## See also

- [`WindowInsetsAnimation`](../window-insets-animation.md)
- [`WindowInsetsAnimationEvent`](../window-insets-animation-event.md)
- [`windowinsetsanimationstart`](../activity/windowinsetsanimationstart-event.md)
