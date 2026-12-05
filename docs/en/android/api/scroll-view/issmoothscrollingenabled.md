---
type: reference
native: "android.widget.ScrollView#setSmoothScrollingEnabled"
---

# `ScrollView`: `isSmoothScrollingEnabled` property

The **`isSmoothScrollingEnabled`** property decides whether [`fullScroll()`](fullscroll.md), [`pageScroll()`](pagescroll.md) and [`arrowScroll()`](arrowscroll.md) scroll with an animation.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`: it scrolls there with an animation.
- Writes are converted with `Boolean()`.
- When it is `false`, these three methods scroll into place immediately, and reading [`scrollY`](../view/scrolly.md) right after the call gives the new position.

## Examples

```js
const scroller = new ScrollView();
scroller.isSmoothScrollingEnabled = false;
```

**Effect**: After `scroller` is put in an activity, calling `scroller.fullScroll('down')` gets to the bottom immediately, and reading `scroller.scrollY` gives the largest value it can scroll to.

## Corresponding Android API

`ScrollView.setSmoothScrollingEnabled(boolean)` and `isSmoothScrollingEnabled()`.

## See also

- [`fullScroll()`](fullscroll.md), [`pageScroll()`](pagescroll.md), [`arrowScroll()`](arrowscroll.md)
