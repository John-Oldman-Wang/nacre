---
type: reference
native: "android.widget.HorizontalScrollView#setSmoothScrollingEnabled"
---

# `HorizontalScrollView`: `isSmoothScrollingEnabled` property

The **`isSmoothScrollingEnabled`** property decides whether [`fullScroll()`](fullscroll.md), [`pageScroll()`](pagescroll.md) and [`arrowScroll()`](arrowscroll.md) animate when they scroll.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`: it scrolls there with an animation.
- A written value is converted with `Boolean()`.
- When it is `false`, these three methods scroll to the position immediately, and reading [`scrollX`](../view/scrollx.md) right after the call gives the new position.

## Examples

```js
const strip = new HorizontalScrollView();
strip.isSmoothScrollingEnabled = false;
```

**Effect**: After `strip` is in an activity, calling `strip.fullScroll('left')` goes back to the far left immediately, and reading `strip.scrollX` gives 0.

## Corresponding Android API

`HorizontalScrollView.setSmoothScrollingEnabled(boolean)` and `isSmoothScrollingEnabled()`.

## See also

- [`fullScroll()`](fullscroll.md), [`pageScroll()`](pagescroll.md), [`arrowScroll()`](arrowscroll.md)
