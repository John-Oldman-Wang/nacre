---
type: reference
native: "android.view.WindowInsetsAnimation.Callback#onPrepare"
---

# `Activity`: `windowinsetsanimationprepare` event

The **`windowinsetsanimationprepare`** event is dispatched when an animation of the window insets is about to start, for example the soft keyboard is about to appear or disappear. At this point the system hasn't dispatched the insets for the end point of the animation yet.

When you receive it you know: the insets this time are carried frame by frame by the animation, and the next [`windowinsetschange`](windowinsetschange-event.md) carries the end-point value, so don't move things according to it yet.

## Syntax

```
activity.addEventListener('windowinsetsanimationprepare', (event) => { })
```

## Event object

[`WindowInsetsAnimationEvent`](../window-insets-animation-event.md), which has one read-only field in addition to `type` and `target`:

**[`animation`](../window-insets-animation-event/animation.md)**

The animation that is about to start, a [`WindowInsetsAnimation`](../window-insets-animation.md). The later `windowinsetsanimationstart`, the per-frame `windowinsetsanimationprogress`, and `windowinsetsanimationend` carry the same object.

At this point its [`lowerBound`](../window-insets-animation/lowerbound.md) and [`upperBound`](../window-insets-animation/upperbound.md) are `null`; [`fraction`](../window-insets-animation/fraction.md) and [`interpolatedFraction`](../window-insets-animation/interpolatedfraction.md) are 0, and [`alpha`](../window-insets-animation/alpha.md) is 1.

- `target` is the activity.
- Can't be canceled: `cancelable` is `false`.

## When it is dispatched

- Dispatched immediately: while the system works on this frame, it waits for the listeners to finish before continuing.
- The order of one animation is: `windowinsetsanimationprepare`, [`windowinsetschange`](windowinsetschange-event.md) (already the end-point value), [`windowinsetsanimationstart`](windowinsetsanimationstart-event.md), one [`windowinsetsanimationprogress`](windowinsetsanimationprogress-event.md) per frame, [`windowinsetsanimationend`](windowinsetsanimationend-event.md). On a Pixel 6 (Android 17, Gboard) this is the order for the keyboard both appearing and disappearing.
- Reading [`activity.windowInsets`](windowinsets.md) at this point still gives the starting value: when the keyboard appears, `ime` is 0.
- Changes the system doesn't animate don't dispatch it, for example switching to the emoji panel or back to the letter keyboard.
- Not dispatched after the activity is destroyed.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  let animating = false;
  activity.addEventListener('windowinsetsanimationprepare', () => {
    animating = true;
    const insets = activity.windowInsets;
    console.log('prepare', insets === null ? null : insets.ime.bottom);
  });
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    console.log('change', animating, insets === null ? null : insets.ime.bottom);
  });
  activity.addEventListener('windowinsetsanimationend', () => {
    animating = false;
  });
});
```

**Result**: Put an input in the activity and tap it to bring up the keyboard; on a Pixel 6 it first prints `prepare 0`, then `change true` and about 346.29: when `windowinsetschange` arrives it is already the value after the keyboard has appeared, and `animating` tells the listener that this time an animation is in charge.

## Corresponding Android API

`WindowInsetsAnimation.Callback.onPrepare(WindowInsetsAnimation animation)`. The runtime installs the callback on the outermost view of the activity, with the dispatch mode that continues to pass to child views. Java installs the callback on a view; here it is dispatched only on the activity.

## See also

- [`windowinsetsanimationstart`](windowinsetsanimationstart-event.md): the animation started
- [`WindowInsetsAnimation`](../window-insets-animation.md#the-order-of-events-in-one-animation): the order of events in one animation
- [Move the interface with the keyboard](../../guides/keyboard.md)
