---
type: reference
native: "-[UIViewPropertyAnimator finishAnimationAtPosition:]"
---

# `UIViewPropertyAnimator`: `finishAnimationAtPosition()` method

The **`finishAnimationAtPosition()`** method ends a stopped animation and decides where the views stop.

## Syntax

```
finishAnimationAtPosition(finalPosition)
```

### Parameters

**`finalPosition`**

A string, one of the three below:

| Value | Effect |
| --- | --- |
| `'end'` | The views jump to the end, that is, to the values written in `animations` (measured) |
| `'start'` | The views jump back to the start, that is, to the values before the animation began |
| `'current'` | The views stop as they look on screen right now (measured: with the `'linear'` curve scrubbed to 0.5, then stopped after waiting 0.1 seconds, `alpha` stops at 0.5) |

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

`finalPosition` isn't one of the three names: `finalPosition has no value "middle"; expected one of: …`, followed by all the values (measured).

**`DOMException`**

- The animation isn't `'stopped'`: `name` is `'InvalidStateError'` (measured), and the message is `finishAnimationAtPosition needs a stopped animator (call stopAnimation(false) first); the animator is active`, ending with the animation's current [`state`](state.md).
- The system refuses the call: `name` is `'InvalidStateError'`, and the message is `finishAnimationAtPosition: the system refused (…)`.

## Description

- After the call, [`state`](state.md) is `'inactive'` right away (measured).
- `'current'` takes how the views look as drawn on screen. If you set [`fractionComplete`](fractioncomplete.md) and then, in the same stretch of code, stop and call `finishAnimationAtPosition('current')`, the screen hasn't drawn the scrubbed position yet, and the views go back to how they looked at the start (measured: `alpha` reads 1). When following a finger, setting the progress and stopping happen in different gesture events, so this doesn't come up.
- [`finish`](finish-event.md) doesn't fire inside this call; it fires in the next turn: when the call returns, it hasn't been received yet (measured). The event's `position` is the position given here (measured).

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(1, {
  curve: 'linear',
  animations() { box.alpha = 0; },
});
animator.addEventListener('finish', (e) => {
  console.log(e.position, box.alpha);
});
animator.pauseAnimation();
animator.fractionComplete = 0.5;
setTimeout(() => {
  animator.stopAnimation(false);
  animator.finishAnimationAtPosition('current');
}, 100);
```

**Result**: After 0.1 seconds, the square stops half transparent, then `current` and 0.5 are printed.

## Corresponding iOS API

`-[UIViewAnimating finishAnimationAtPosition:]`. `UIViewAnimatingPositionEnd` is written `'end'`, `UIViewAnimatingPositionStart` is written `'start'`, and `UIViewAnimatingPositionCurrent` is written `'current'`. In ObjC, calling it in another state throws an ObjC exception; here it throws `InvalidStateError`.

## See also

- [`stopAnimation()`](stopanimation.md)
- [`UIViewAnimatingEvent`](../ui-view-animating-event.md): the event object of `finish`
