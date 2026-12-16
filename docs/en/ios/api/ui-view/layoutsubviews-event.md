---
type: reference
native: "-[UIView layoutSubviews]"
---

# `UIView`: `layoutsubviews` event

The **`layoutsubviews`** event fires after a view finishes laying out its subviews, only on initial measurement or when its size (`bounds.size`) or safe area insets (`safeAreaInsets`) changed since the previous emission.

Use this to keep sublayers (`CALayer`) sized to the view or recalculate heights when width changes.

## Syntax

```
view.addEventListener('layoutsubviews', (event) => { })
```

## Event object

[`Event`](../event.md). There are no extra fields; read the updated dimensions from `view.bounds` and `view.safeAreaInsets`.

Cannot be canceled.

## When it fires

- Fires **synchronously on the spot** right after UIKit runs `layoutSubviews`. For example, updating constraints and calling `layoutIfNeeded()` inside [`UIView.animateWithDuration()`](animatewithduration.md) runs the listener inside the animation block.
- Deduplicated by `(bounds.size, safeAreaInsets)`: calling `setNeedsLayout()` + `layoutIfNeeded()` repeatedly without changing size or safe area insets does not re-fire.
- Removing the last `layoutsubviews` listener on the view resets the deduplication snapshot; re-subscribing fires again on the next layout pass.
- Incurs zero callback overhead when no listener is attached.

## Examples

```js
const card = new UIView();
card.frame = new CGRect(0, 0, 120, 40);
const bg = new CALayer();
card.layer.addSublayer(bg);

card.addEventListener('layoutsubviews', () => {
  bg.frame = card.bounds;
});

card.layoutIfNeeded();
console.log(bg.frame.width, bg.frame.height);
```

**Result**: the console outputs `120 40`. When `card` is resized later and laid out again, `bg.frame` updates synchronously.

## Corresponding iOS API

Overriding `-[UIView layoutSubviews]`. Exposed as an event here, firing synchronously when observed and `(bounds.size, safeAreaInsets)` changed.

## See also

- [`layoutIfNeeded()`](layoutifneeded.md)
- [`bounds`](bounds.md), [`safeAreaInsets`](safeareainsets.md)
- [`UIViewController`: `layout`](../ui-view-controller/layout-event.md)
