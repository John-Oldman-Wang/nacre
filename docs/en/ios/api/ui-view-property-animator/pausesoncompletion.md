---
type: reference
native: UIViewPropertyAnimator.pausesOnCompletion
---

# `UIViewPropertyAnimator`: `pausesOnCompletion` property

The **`pausesOnCompletion`** property determines whether the animation ends when it reaches the end, or stays there and waits.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | Doesn't end on reaching the end: [`state`](state.md) is still `'active'`, [`isRunning`](isrunning.md) becomes `false`, [`fractionComplete`](fractioncomplete.md) is 1, [`finish`](finish-event.md) doesn't fire, and [`runningchange`](runningchange-event.md) fires (measured). Afterward it can be played back in reverse or scrubbed again |
| `false` | Ends on reaching the end: `state` becomes `'inactive'`, and `finish` fires |

- Readable and writable.
- Defaults to `false` (measured).
- Converted with `Boolean()` on write.
- No event fires when it changes: only code changes it.
- When it is `true`, to end the animation, call [`stopAnimation(false)`](stopanimation.md) and then [`finishAnimationAtPosition()`](finishanimationatposition.md); `finish` fires then (measured).

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.2, {
  animations() { box.alpha = 0.5; },
});
animator.pausesOnCompletion = true;
animator.addEventListener('runningchange', () => {
  if (!animator.isRunning && animator.fractionComplete === 1) {
    console.log('Paused at the end', animator.state);
  }
});
animator.startAnimation();
```

**Result**: After 0.2 seconds, prints `Paused at the end active`.

## Corresponding iOS API

`UIViewPropertyAnimator.pausesOnCompletion`. In ObjC, the completion handler isn't called in this case, and you observe `running` with KVO; here, listen for `runningchange`.

## See also

- [`runningchange`](runningchange-event.md)
