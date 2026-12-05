---
type: reference
native: "android.view.WindowInsetsAnimation.Callback#onStart"
---

# `Activity`: `windowinsetsanimationstart` event

The **`windowinsetsanimationstart`** event is dispatched when an animation of the window insets starts. At this point the bounds of the animation are known: for example, for the keyboard appearing, the bottom edge of the lower bound is 0 and the bottom edge of the upper bound is the height of the keyboard.

## Syntax

```
activity.addEventListener('windowinsetsanimationstart', (event) => { })
```

## Event object

[`WindowInsetsAnimationEvent`](../window-insets-animation-event.md), which has one read-only field in addition to `type` and `target`:

**[`animation`](../window-insets-animation-event/animation.md)**

The animation that started, the same object carried by [`windowinsetsanimationprepare`](windowinsetsanimationprepare-event.md).

From now on its [`lowerBound`](../window-insets-animation/lowerbound.md) and [`upperBound`](../window-insets-animation/upperbound.md) have values and don't change until the animation ends. [`fraction`](../window-insets-animation/fraction.md) and [`interpolatedFraction`](../window-insets-animation/interpolatedfraction.md) are 0, and [`alpha`](../window-insets-animation/alpha.md) is 1.

- `target` is the activity.
- Can't be canceled: `cancelable` is `false`.

## When it is dispatched

- Dispatched immediately: while the system works on this frame, it waits for the listeners to finish before continuing.
- After [`windowinsetschange`](windowinsetschange-event.md) and before the first [`windowinsetsanimationprogress`](windowinsetsanimationprogress-event.md).
- From now until the animation ends, reading [`activity.windowInsets`](windowinsets.md) always gives the end-point value. Get the value of each frame from the `windowinsetsanimationprogress` event.
- Not dispatched after the activity is destroyed.

On a Pixel 6 (Android 17, animator duration scale 1, Gboard):

| | Keyboard appearing | Keyboard disappearing |
| --- | --- | --- |
| `animation.types` | `['ime']` | `['ime']` |
| `animation.duration` | 285 ms | 285 ms |
| `lowerBound.bottom` | 0 | 0 |
| `upperBound.bottom` | 346.29 dp | 346.29 dp |

When disappearing, the bounds are the same as when appearing, not reversed.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    const animation = ev.animation;
    if (animation === null || animation.lowerBound === null || animation.upperBound === null) return;
    console.log(animation.duration, animation.lowerBound.bottom, animation.upperBound.bottom);
  });
});
```

**Result**: Put an input in the activity and tap it to bring up the keyboard; on a Pixel 6 it prints `285 0` and about 346.29: the duration (ms) and the bottom edges (dp) of the lower and upper bounds.

## Corresponding Android API

`WindowInsetsAnimation.Callback.onStart(WindowInsetsAnimation animation, WindowInsetsAnimation.Bounds bounds)`. `getLowerBound()` and `getUpperBound()` of `bounds` are `animation.lowerBound` and `animation.upperBound` here, with the unit converted to dp. Java requires the callback to return the bounds; here there is no return value: what the system gets is still the original bounds.

## See also

- [`windowinsetsanimationprogress`](windowinsetsanimationprogress-event.md): every frame
- [`lowerBound`](../window-insets-animation/lowerbound.md), [`upperBound`](../window-insets-animation/upperbound.md)
- [`WindowInsetsAnimation`](../window-insets-animation.md)
