---
type: reference
native: "-[UIViewPropertyAnimator addCompletion:]"
---

# `UIViewPropertyAnimator`: `finish` event

The **`finish`** event fires when the animation ends and [`state`](state.md) goes back to `'inactive'`.

## Syntax

```
animator.addEventListener('finish', (event) => { })
```

## Event object

A [`UIViewAnimatingEvent`](../ui-view-animating-event.md) (measured). Besides `type` and `target`, it carries one field:

**[`position`](../ui-view-animating-event/position.md)**

Where the views stopped:

| Value | When |
| --- | --- |
| `'end'` | It played forward to the end (measured), or `finishAnimationAtPosition('end')` was called (measured) |
| `'start'` | It played backward to the start (measured), or `finishAnimationAtPosition('start')` was called |
| `'current'` | `finishAnimationAtPosition('current')` was called (measured) |

Not cancelable.

## When it fires

- When the animation finishes playing on its own (measured).
- After [`finishAnimationAtPosition()`](finishanimationatposition.md) (measured). It doesn't fire inside that call; it fires in the next turn (measured).
- **It fires once each time the animation finishes playing**: if the same animation gets new `animations` after it finishes and is started again, the same listener receives it again (measured).
- [`stopAnimation(true)`](stopanimation.md) doesn't fire it (measured).
- When [`pausesOnCompletion`](pausesoncompletion.md) is `true`, reaching the end doesn't fire it (measured); it fires only after you call `stopAnimation(false)` and `finishAnimationAtPosition()`.
- While the animation is running, it isn't garbage-collected even if your code doesn't keep a reference to it, and `finish` fires to the original listeners as usual (measured).
- In the type definitions, `addEventListener()` only accepts `'finish'` and `'runningchange'`. At runtime, listening for another name doesn't throw: it is treated as a custom event and only fires when you dispatch it yourself with `dispatchEvent()` (measured).

## Examples

```js
const sheet = new UIView();
const animator = new UIViewPropertyAnimator(0.3, {
  animations() { sheet.alpha = 0; },
});
animator.addEventListener('finish', (e) => {
  if (e.position === 'end') sheet.removeFromSuperview();
});
animator.startAnimation();
```

**Effect**: After the fade-out finishes, `sheet` is removed from the view hierarchy.

## Corresponding iOS API

The block added with `-[UIViewImplicitlyAnimating addCompletion:]`. The ObjC completion blocks are cleared when the animation ends, so they have to be added again before each run; the listener here stays in effect and receives the event each time the animation finishes.

## See also

- [`UIViewAnimatingEvent`](../ui-view-animating-event.md)
- [`runningchange`](runningchange-event.md)
