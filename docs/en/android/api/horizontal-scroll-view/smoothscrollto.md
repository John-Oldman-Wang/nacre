---
type: reference
native: "android.widget.HorizontalScrollView#smoothScrollTo"
---

# `HorizontalScrollView`: `smoothScrollTo()` method

The **`smoothScrollTo()`** method scrolls to a horizontal position with an animation.

## Syntax

```
smoothScrollTo(x)
```

### Parameters

**`x`**

The position to scroll to, in [dp](../units.md), the same as [`scrollX`](../view/scrollx.md). Converted with `Number()`.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'smoothScrollTo': 1 argument required, but only 0 present.`
- Not a finite number: for example `smoothScrollTo: expected a finite number, got "x"`.

## Description

- When the `HorizontalScrollView` is in an activity and has been laid out: it scrolls all the way there, and [`scroll`](../view/scroll-event.md) is dispatched many times along the way. When it arrives, `scrollX` reads exactly `x`. On a Pixel 6 (Android 17), scrolling from 0 to 900 dp took under 2 seconds.
- When the view is free, or has just been put in an activity and not laid out yet: it is the same as writing `scrollX = x`, with no animation.
- When `x` is beyond the range of the content, it stops at the farthest position it can scroll to.

## Examples

```js
const strip = new HorizontalScrollView();
const back = new TextView();
back.text = 'Back to start';
back.addEventListener('click', () => {
  strip.smoothScrollTo(0);
});
```

**Effect**: After `strip` and `back` are both in an activity, tapping "Back to start" scrolls `strip` back to the far left with an animation.

## Corresponding Android API

`HorizontalScrollView.smoothScrollTo(int x, int y)`. JS takes only the horizontal position, in dp.

## See also

- [`scrollX`](../view/scrollx.md): scroll there without an animation
- [`fullScroll()`](fullscroll.md): scroll to the far left or far right
