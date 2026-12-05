---
type: reference
native: "android.view.WindowInsetsAnimation.Bounds#getUpperBound"
---

# `WindowInsetsAnimation`: `upperBound` property

The read-only **`upperBound`** property is the largest the kinds of insets that are moving reach in this animation. In a keyboard animation its bottom is the height of the fully popped-up keyboard.

## Value

An [`Insets`](../insets.md), in [dp](../units.md); or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- At [`windowinsetsanimationprepare`](../activity/windowinsetsanimationprepare-event.md) it is `null`: the system hasn't given the bounds yet.
- Set at [`windowinsetsanimationstart`](../activity/windowinsetsanimationstart-event.md) and unchanged afterward. When you listen only to [`windowinsetsanimationend`](../activity/windowinsetsanimationend-event.md), the animation `end` carries also has the bounds.
- When the keyboard pops up, `ime.bottom` in the last frame equals `upperBound.bottom`, and after it has popped up, the `ime.bottom` read from `activity.windowInsets` also equals it.
- The bounds for popping up and hiding are the same, not reversed: on a Pixel 6 (Android 17, Gboard) `upperBound.bottom` is 346.29 dp both times.
- When the screen is turned to landscape while the keyboard is up, Gboard fills the whole screen and takes no insets, and `upperBound.bottom` of that animation is 0 (tried by hand).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    const upper = ev.animation?.upperBound;
    if (upper == null) return;
    console.log('Keyboard height', upper.bottom);
  });
});
```

**Result**: On a Pixel 6 (Gboard), tap the input field to bring up the keyboard, and it prints `Keyboard height` and about 346.29.

## Corresponding Android API

`WindowInsetsAnimation.Bounds.getUpperBound()`. Java gives it in the second parameter of `onStart(animation, bounds)`; here it is on the animation object. Java uses integer pixels; here it is dp.

## See also

- [`lowerBound`](lowerbound.md)
- [`interpolatedFraction`](interpolatedfraction.md): the value of this frame is taken between the bounds by it
