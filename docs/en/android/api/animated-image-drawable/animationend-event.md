---
type: reference
native: "android.graphics.drawable.Animatable2.AnimationCallback#onAnimationEnd"
---

# `AnimatedImageDrawable`: `animationend` event

The **`animationend`** event is dispatched when the animated image stops playing: it has finished playing according to [`repeatCount`](repeatcount.md), or it was stopped by [`stop()`](stop.md).

## Syntax

```
addEventListener('animationend', (event) => { })
```

## Event object

A plain `Event` with no fields besides `type` and `target`. `target` is this animated image. The event object has no field that tells "finished playing" from "was stopped".

It can't be canceled: `cancelable` is `false`, and `preventDefault()` has no effect.

## When it is dispatched

- When `repeatCount` is a number, it is dispatched after the last pass finishes.
- It is dispatched when `stop()` is called while playing. When `repeatCount` is `'infinite'`, this is the only case.
- It is dispatched after it has stopped: the listener is called only after the code currently running finishes.
- When the same animated image is used on several views, it is dispatched only once, not once per view.
- An animated image is not a view and isn't either free or attached, so you can add a listener at any time.

## Examples

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
if (d instanceof AnimatedImageDrawable) {
  d.repeatCount = 0;
  d.addEventListener('animationend', () => {
    console.log('Finished playing');
  }, { once: true });
  const view = new ImageView();
  view.drawable = d;
  d.start();
}
```

**Effect**: After `view` is put in an activity, the animated image plays once and the console prints `Finished playing`.

## Corresponding Android API

`Animatable2.AnimationCallback.onAnimationEnd(Drawable)`. Java registers the callback with `registerAnimationCallback()`; here you use `addEventListener()`.

## See also

- [`animationstart`](animationstart-event.md): playing starts
- [`stop()`](stop.md)
