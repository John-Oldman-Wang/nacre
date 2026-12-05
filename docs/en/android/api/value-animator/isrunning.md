---
type: reference
native: "android.animation.ValueAnimator#isRunning"
---

# `ValueAnimator`: `isRunning` property

The read-only **`isRunning`** property indicates whether the animation is playing at this moment. The period of waiting for [`startDelay`](startdelay.md) doesn't count.

## Value

A boolean.

- Readable: yes. Each read is the system's value at that moment.
- Writable: no. Assigning to it throws `TypeError`.
- `true`: it has started, finished waiting for the delay, and not yet ended.
- `false`: it hasn't started, is still waiting for the delay, has finished, or was canceled.
- Read inside an [`end`](../animator/end-event.md) event listener, it is already `false`.

## Examples

```js
const slow = new ValueAnimator({ values: [0, 1], duration: 2000 });
console.log(slow.isRunning);
slow.start();
setTimeout(() => { console.log(slow.isRunning); }, 100);
```

**Result**: The console prints `false` first, then `true` after 100 ms.

## Corresponding Android API

`ValueAnimator.isRunning()`.

## See also

- [`isStarted`](isstarted.md): waiting for the delay counts as started
- [`isPaused`](ispaused.md)
