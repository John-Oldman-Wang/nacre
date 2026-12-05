---
type: reference
native: "android.view.WindowInsetsAnimation#getFraction"
---

# `WindowInsetsAnimation`: `fraction` property

The read-only **`fraction`** property is how far this animation has gone by time, from 0 to 1.

## Value

A number between 0 and 1, without a unit.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Updated to the value of that moment before each event is dispatched. If you hold the animation object and read it elsewhere, you get the value at the most recent event.
- On a Pixel 6 (Android 17, Gboard), when the keyboard pops up, it is 0 at `prepare` and `start`, never decreases in any frame, and is 1 at `end`.
- When the animation is abandoned, the `fraction` at `end` is also 1: that is what happens when you hide the keyboard with the back gesture and give up halfway (tried by hand). So a `fraction` of 1 doesn't mean the insets reached the end; read `activity.windowInsets` once after `end`.

`fraction` advances at a constant speed over time. For where the insets actually are in this frame, calculate with [`interpolatedFraction`](interpolatedfraction.md), or read the `windowInsets` of the `windowinsetsanimationprogress` event directly.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    for (const animation of ev.animations) {
      console.log(animation.fraction.toFixed(2));
    }
  });
});
```

**Result**: When you tap the input field to bring up the keyboard, one number is printed per frame, growing from 0 toward 1.

## Corresponding Android API

`WindowInsetsAnimation.getFraction()`.

## See also

- [`interpolatedFraction`](interpolatedfraction.md): how far it has gone by the system's speed curve
- [`duration`](duration.md)
