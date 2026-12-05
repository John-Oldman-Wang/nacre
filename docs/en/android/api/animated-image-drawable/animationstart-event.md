---
type: reference
native: "android.graphics.drawable.Animatable2.AnimationCallback#onAnimationStart"
---

# `AnimatedImageDrawable`: `animationstart` event

The **`animationstart`** event is dispatched when the animated image starts playing.

## Syntax

```
addEventListener('animationstart', (event) => { })
```

## Event object

A plain `Event` with no fields besides `type` and `target`. `target` is this animated image.

It can't be canceled: `cancelable` is `false`, and `preventDefault()` has no effect.

## When it is dispatched

- It is dispatched when the animated image starts playing after [`start()`](start.md) is called.
- It is dispatched after playing has started: the listener is called only after the code currently running finishes, not inside `start()`.
- When the same animated image is used on several views, it is dispatched only once, not once per view.
- An animated image is not a view and isn't either free or attached, so you can add a listener at any time.

## Examples

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
if (d instanceof AnimatedImageDrawable) {
  d.addEventListener('animationstart', () => {
    console.log('Started playing');
  });
  const view = new ImageView();
  view.drawable = d;
  d.start();
}
```

**Effect**: After `view` is put in an activity, the console prints `Started playing`.

## Corresponding Android API

`Animatable2.AnimationCallback.onAnimationStart(Drawable)`. Java registers the callback with `registerAnimationCallback()`; here you use `addEventListener()`.

## See also

- [`animationend`](animationend-event.md): finished playing or stopped
- [`start()`](start.md)
