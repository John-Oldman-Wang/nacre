---
type: reference
native: "android.view.WindowInsetsAnimation#getDurationMillis"
---

# `WindowInsetsAnimation`: `duration` property

The read-only **`duration`** property is the duration of this animation, in milliseconds.

## Value

A number, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change in the same animation from start to end.
- When the animation follows the finger and has no fixed duration, it is `null`, for example when the keyboard is hidden with the back gesture.

Measured on a Pixel 6 (Android 17, animation duration scale 1, Gboard):

| Animation | `duration` |
| --- | --- |
| Keyboard pops up | 285 |
| Keyboard hides | 285 |
| Screen turned to landscape while the keyboard is up | 200 |
| Keyboard hidden with the back gesture | `null` |

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    const animation = ev.animation;
    if (animation === null) return;
    console.log(animation.duration === null ? 'follows the finger' : animation.duration + ' ms');
  });
});
```

**Result**: On a Pixel 6, tap the input field to bring up the keyboard, and it prints `285 ms`; hide the keyboard with the back gesture, and it prints `follows the finger`.

## Corresponding Android API

`WindowInsetsAnimation.getDurationMillis()`. Where Java gives -1, it is `null` here.

## See also

- [`fraction`](fraction.md): how far it has gone by time
- [`WindowInsetsAnimation`](../window-insets-animation.md)
