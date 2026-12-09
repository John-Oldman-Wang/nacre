---
type: reference
native: UIViewPropertyAnimator.delay
---

# `UIViewPropertyAnimator`: `delay` property

The **`delay`** property is the time to wait before the animation starts.

## Value

A number, in seconds.

- Read-only. Assigning to it throws `TypeError`.
- Defaults to 0 (measured).
- Calling [`startAnimationAfterDelay()`](startanimationafterdelay.md) sets it to the delay given in that call (measured). The `delay` of [`runningPropertyAnimatorWithDuration()`](runningpropertyanimatorwithduration.md) is also reflected here.

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.2, {
  animations() { box.alpha = 0.5; },
});
animator.startAnimationAfterDelay(0.2);
console.log(animator.delay);
```

**Result**: Prints `0.2`.

## Corresponding iOS API

`UIViewPropertyAnimator.delay`.

## See also

- [`startAnimationAfterDelay()`](startanimationafterdelay.md)
