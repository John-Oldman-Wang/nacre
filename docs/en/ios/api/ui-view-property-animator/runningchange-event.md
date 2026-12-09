---
type: reference
native: UIViewPropertyAnimator.running
---

# `UIViewPropertyAnimator`: `runningchange` event

The **`runningchange`** event fires when [`isRunning`](isrunning.md) changes.

## Syntax

```
animator.addEventListener('runningchange', (event) => { })
```

## Event object

An [`Event`](../event.md), with no other fields. To find out what it changed to, read `animator.isRunning`.

Not cancelable.

## When it fires

- `isRunning` changes from `false` to `true`, or the other way around. Measured: one run with [`pausesOnCompletion`](pausesoncompletion.md) set to `true` receives it twice: once at the start, when `isRunning` is `true`, and once on reaching the end, when it is `false` and `state` is still `'active'`.
- The most common case is when `pausesOnCompletion` is `true`: reaching the end doesn't fire [`finish`](finish-event.md), and only this event tells your code that the animation has stopped at the end: `isRunning` is `false`, [`state`](state.md) is `'active'`, and [`fractionComplete`](fractioncomplete.md) is 1 (measured).

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.2, {
  animations() { box.alpha = 0.5; },
});
animator.pausesOnCompletion = true;
animator.addEventListener('runningchange', () => {
  console.log(animator.isRunning, animator.state);
});
animator.startAnimation();
```

**Result**: First prints `true active`, then about 0.2 seconds later prints `false active`.

## Corresponding iOS API

Observing `running` of `UIViewAnimating` with KVO.

## See also

- [`isRunning`](isrunning.md)
- [`pausesOnCompletion`](pausesoncompletion.md)
