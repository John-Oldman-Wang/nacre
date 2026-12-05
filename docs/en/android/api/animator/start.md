---
type: reference
native: "android.animation.Animator#start"
---

# `Animator`: `start()` method

The **`start()`** method makes an animator play once from the beginning.

## Syntax

```
start()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

`ValueAnimator` doesn't throw. `ObjectAnimator` throws in the following two cases:

**`DOMException`** (`InvalidStateError`)

- The target view ([`target`](../object-animator/target.md)) is free and not in any activity: `Failed to execute 'start': the view is not attached to an activity`.

**`RangeError`**

- [`values`](../object-animator/values.md) is outside the range of the target property, for example an `alpha` value not between 0 and 1: `start: expected a number between 0 and 1, got 2`.

After a throw the animation has not started, and `isStarted` is still `false`.

## Description

- It first waits [`startDelay`](../value-animator/startdelay.md) milliseconds, then plays from the first value to the last value of [`values`](../value-animator/values.md), taking [`duration`](../value-animator/duration.md) milliseconds.
- Right after `start()`, [`isStarted`](../value-animator/isstarted.md) is `true`. The `start` event is dispatched a little later, not synchronously inside that line.
- After one play finishes you can call `start()` again for a second play. Settings changed between the two plays (`values`, `duration` and so on) take effect on the next play.
- When [`application.animatorDurationScale`](../application/animatordurationscale.md) is 0, the animation ends as soon as it starts, and `end` is dispatched immediately.

## Examples

```js
const counter = new ValueAnimator({ values: [0, 100], duration: 1000 });
counter.addEventListener('update', () => {
  console.log(counter.animatedValue);
});
counter.start();
```

**Result**: Over the next second, the console prints one number per frame, rising from 0 to 100; the last one is `100`.

## Corresponding Android API

`Animator.start()`.

## See also

- [`end()`](end.md): don't play, jump straight to the end
- [`cancel()`](cancel.md): stop at the current value
- The [`start`](start-event.md) event
