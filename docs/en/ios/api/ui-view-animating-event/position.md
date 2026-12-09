---
type: reference
native: UIViewAnimatingPosition
---

# `UIViewAnimatingEvent`: `position` property

The **`position`** property says where in the animation the view stopped when the animation ended.

## Value

A string, one of the three below:

| Value | Meaning |
| --- | --- |
| `'end'` | The view stopped at the end, that is, at the values written in `animations`. The animation played forward to the end, or [`finishAnimationAtPosition('end')`](../ui-view-property-animator/finishanimationatposition.md) was called |
| `'start'` | The view went back to the start, that is, to the values before the animation began. The animation played backward to the end while [`isReversed`](../ui-view-property-animator/isreversed.md) was `true`, or `finishAnimationAtPosition('start')` was called |
| `'current'` | The view stopped as it looked at the moment the animation ended. `finishAnimationAtPosition('current')` was called |

- Read-only. Assigning to it throws `TypeError`.
- Required when the event is created with [`new`](constructor.md).

## Examples

```js
const drawer = new UIView();
const animator = new UIViewPropertyAnimator(0.3, {
  animations() { drawer.alpha = 0; },
});
animator.addEventListener('finish', (e) => {
  if (e.position === 'end') drawer.removeFromSuperview();
});
animator.startAnimation();
```

**Effect**: After the animation plays forward to the end, `drawer` is removed from the view hierarchy; when it plays backward to the start, `drawer` stays.

## Corresponding iOS API

The `UIViewAnimatingPosition` received by the `addCompletion:` block. `UIViewAnimatingPositionEnd` is written `'end'`, `UIViewAnimatingPositionStart` is written `'start'`, and `UIViewAnimatingPositionCurrent` is written `'current'`.

## See also

- [`finish`](../ui-view-property-animator/finish-event.md): the event that carries this property
