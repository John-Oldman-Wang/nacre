---
type: reference
native: "android.view.WindowInsetsAnimation.Bounds#getLowerBound"
---

# `WindowInsetsAnimation`: `lowerBound` property

The read-only **`lowerBound`** property is the smallest the kinds of insets that are moving reach in this animation. In a keyboard animation its bottom is 0: when the keyboard is fully hidden.

## Value

An [`Insets`](../insets.md), in [dp](../units.md); or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- At [`windowinsetsanimationprepare`](../activity/windowinsetsanimationprepare-event.md) it is `null`: the system hasn't given the bounds yet.
- Set at [`windowinsetsanimationstart`](../activity/windowinsetsanimationstart-event.md) and unchanged afterward. When you listen only to [`windowinsetsanimationend`](../activity/windowinsetsanimationend-event.md), the animation `end` carries also has the bounds.
- The bounds for popping up and hiding are the same, not reversed: on a Pixel 6 (Android 17, Gboard) both times the bottom runs from 0 to 346.29 dp.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationprepare', (ev) => {
    console.log('prepare', ev.animation?.lowerBound);
  });
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    console.log('start', ev.animation?.lowerBound?.bottom);
  });
});
```

**Result**: Tap the input field to bring up the keyboard. It first prints `prepare null`, then `start 0`.

## Corresponding Android API

`WindowInsetsAnimation.Bounds.getLowerBound()`. Java gives it in the second parameter of `onStart(animation, bounds)`; here it is on the animation object. Java uses integer pixels; here it is dp.

## See also

- [`upperBound`](upperbound.md)
- [`interpolatedFraction`](interpolatedfraction.md): the value of this frame is taken between the bounds by it
