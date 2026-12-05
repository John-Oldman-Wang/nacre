---
type: reference
native: "android.widget.ScrollView#smoothScrollTo"
---

# `ScrollView`: `smoothScrollTo()` method

The **`smoothScrollTo()`** method scrolls to a vertical position with an animation.

## Syntax

```
smoothScrollTo(y)
```

### Parameters

**`y`**

The position to scroll to, in [dp](../units.md), the same as [`scrollY`](../view/scrolly.md). Converted with `Number()`.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- No argument is passed: `Failed to execute 'smoothScrollTo': 1 argument required, but only 0 present.`
- Not a finite number: for example `smoothScrollTo: expected a finite number, got "x"`.

## Description

- When the `ScrollView` is in an activity and has been laid out: it doesn't get there immediately but scrolls all the way, dispatching [`scroll`](../view/scroll-event.md) many times along the way. When it arrives, `scrollY` reads exactly `y`. On a Pixel 6 (Android 17), scrolling from 200 dp to 1200 dp took less than 2 seconds.
- When the view is free, or has just been put in an activity and not laid out yet: it is the same as writing `scrollY = y`, with no animation.
- When `y` is outside the range of the content, it stops at the farthest position it can scroll to.

## Examples

```js
const scroller = new ScrollView();
const toTop = new TextView();
toTop.text = 'Back to top';
toTop.addEventListener('click', () => {
  scroller.smoothScrollTo(0);
});
```

**Effect**: After `scroller` and `toTop` are both put in an activity, tapping "Back to top" scrolls `scroller` back to the very top with an animation.

## Corresponding Android API

`ScrollView.smoothScrollTo(int x, int y)`. JS takes only the vertical position, in dp.

## See also

- [`scrollY`](../view/scrolly.md): scroll there without an animation
- [`fullScroll()`](fullscroll.md): scroll to the very top or bottom
- [`scrollToDescendant()`](scrolltodescendant.md): scroll until a view comes into view
