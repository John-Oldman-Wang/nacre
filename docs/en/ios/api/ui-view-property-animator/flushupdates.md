---
type: reference
native: UIViewPropertyAnimator.flushUpdates
---

# `UIViewPropertyAnimator`: `flushUpdates` property

The **`flushUpdates`** property determines whether, when the animation starts and ends, the system first applies changes that haven't taken effect yet: layout (such as constraints you just changed) and trait changes.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | On entering and leaving the animation, pending layout and trait changes are applied first, then the animation starts or ends |
| `false` | No extra handling |

- Readable and writable.
- Defaults to `false` (measured).
- Converted with `Boolean()` on write.
- No event fires when it changes: only code changes it.
- The difference between the two values comes from iOS's definition and is **not verified in the simulator**.

## Examples

```js
const animator = new UIViewPropertyAnimator(0.3);
animator.flushUpdates = true;
console.log(animator.flushUpdates);
```

**Result**: Prints `true`.

## Corresponding iOS API

`UIViewPropertyAnimator.flushUpdates`.

## See also

- `layoutIfNeeded()` on [`UIView`](../ui-view.md): applies layout changes yourself
