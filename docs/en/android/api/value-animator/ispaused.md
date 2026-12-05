---
type: reference
native: "android.animation.ValueAnimator#isPaused"
---

# `ValueAnimator`: `isPaused` property

The read-only **`isPaused`** property indicates whether the animation is paused by [`pause()`](../animator/pause.md).

## Value

A boolean.

- Readable: yes. Each read is the system's value at that moment.
- Writable: no. Assigning to it throws `TypeError`.
- Default: `false`.
- Right after `pause()` it is `true`; right after [`resume()`](../animator/resume.md) it is `false`.

## Examples

```js
const slow = new ValueAnimator({ values: [0, 1], duration: 2000 });
slow.start();
setTimeout(() => {
  slow.pause();
  console.log(slow.isPaused);
  slow.resume();
  console.log(slow.isPaused);
}, 100);
```

**Result**: The console prints `true` first, then `false`.

## Corresponding Android API

`Animator.isPaused()`.

## See also

- The [`pause`](../animator/pause-event.md) and [`resume`](../animator/resume-event.md) events
