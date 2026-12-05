---
type: reference
native: "android.view.WindowInsetsAnimation.Callback#onProgress"
---

# `Activity`: `windowinsetsanimationprogress` event

The **`windowinsetsanimationprogress`** event is dispatched once per frame while an animation of the window insets runs, carrying the insets of that frame. To make an input bar or similar interface move with the keyboard frame by frame, move it in this event according to the insets it carries.

## Syntax

```
activity.addEventListener('windowinsetsanimationprogress', (event) => { })
```

## Event object

[`WindowInsetsAnimationProgressEvent`](../window-insets-animation-progress-event.md), which has two read-only fields in addition to `type` and `target`:

**[`windowInsets`](../window-insets-animation-progress-event/windowinsets.md)**

The insets of this frame, a [`WindowInsets`](../window-insets.md), in [dp](../units.md).

**[`animations`](../window-insets-animation-progress-event/animations.md)**

The animations running in this frame, a frozen array. The elements are the same objects carried by `windowinsetsanimationprepare` and `windowinsetsanimationstart`, with `fraction`, `interpolatedFraction`, and `alpha` already updated to the values of this frame.

- `target` is the activity.
- Can't be canceled: `cancelable` is `false`.

## When it is dispatched

- Dispatched immediately: before drawing this frame, the system waits for the listeners to finish. View properties changed in the listener are drawn in the same frame as this frame of the keyboard. Measured by screen recording on a Pixel 6: moving the input bar according to this frame's `ime`, in every frame the difference between the bottom edge of the input bar and the top edge of the keyboard is within 1 pixel.
- Once per frame, after [`windowinsetsanimationstart`](windowinsetsanimationstart-event.md) and before [`windowinsetsanimationend`](windowinsetsanimationend-event.md).
- While the animation runs, reading [`activity.windowInsets`](windowinsets.md) gives the end-point value, not that of this frame.
- Not dispatched after the activity is destroyed. Adding a listener on a destroyed activity doesn't throw.

On a Pixel 6 (Android 17, animator duration scale 1, Gboard):

- The keyboard appearing dispatched 26 times and disappearing dispatched 28 times, with 11 to 18 milliseconds between two adjacent ones.
- When appearing, `ime.bottom` is 0, 0, 14.9, 80.4, … increasing up to 346.3; when disappearing, the first two frames are still 346.3 and it then decreases to 0.
- When the keyboard is dismissed with the back gesture, the animation follows the finger, and it dispatches 56 to 84 times.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @type {number[]} */
  let frames = [];
  activity.addEventListener('windowinsetsanimationstart', () => {
    frames = [];
  });
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    if (ev.windowInsets !== null) frames.push(Math.round(ev.windowInsets.ime.bottom));
  });
  activity.addEventListener('windowinsetsanimationend', () => {
    console.log(frames.length, frames.join(' '));
  });
});
```

**Result**: Put an input in the activity and tap it to bring up the keyboard; when the animation ends it prints one line: first the number of frames, then the keyboard height of each frame (dp, rounded). On a Pixel 6 the first number is 26, and the rest increase from 0 to 346.

## Corresponding Android API

`WindowInsetsAnimation.Callback.onProgress(WindowInsets insets, List<WindowInsetsAnimation> runningAnimations)`. The two parameters are the event object's `windowInsets` and `animations` here, with the unit of the insets converted to dp. Java requires the callback to return insets; here there is no return value: what the system gets is still the original insets, passed to child views as usual.

## See also

- [`WindowInsetsAnimationProgressEvent`](../window-insets-animation-progress-event.md)
- [`WindowInsetsAnimation`](../window-insets-animation.md#move-an-input-bar-with-the-keyboard): a complete example of an input bar following the keyboard
- [Move the interface with the keyboard](../../guides/keyboard.md)
