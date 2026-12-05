---
type: reference
native: android.graphics.Insets
status: partial
---

# `Insets`

**`Insets`** says how far each of the four sides of a rectangle takes up toward the inside: [`left`](insets/left.md), [`top`](insets/top.md), [`right`](insets/right.md), [`bottom`](insets/bottom.md). The unit is [dp](units.md), and the values can be fractional.

The runtime hands `Insets` to JS in two places:

- Each entry of [`WindowInsets`](window-insets.md): which sides of the window the status bar, the navigation bar, the keyboard and so on take up.
- [`lowerBound`](window-insets-animation/lowerbound.md) and [`upperBound`](window-insets-animation/upperbound.md) of [`WindowInsetsAnimation`](window-insets-animation.md): the smallest and the largest the insets reach during one animation.

It is a snapshot: the four numbers are fixed when you get it and never change afterward. To get new values, read them from the activity again.

The four sides are the left, top, right and bottom of the screen, and they don't change with the writing direction of the language. When you write them into properties that distinguish start from end, such as `paddingStart` and `paddingEnd`, start is the right side in right-to-left languages; see [Units](units.md#left-and-right-versus-start-and-end).

**Inheritance**: `Insets` doesn't inherit from any other class.

## Constructor

It can't be created with `new`. `new Insets()` throws `TypeError: Illegal constructor: Insets is given by the system`.

## Instance properties

All the properties below are read-only. Assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`left`](insets/left.md) <small>read-only</small> | How much the left side takes up, in dp |
| [`top`](insets/top.md) <small>read-only</small> | How much the top side takes up, in dp |
| [`right`](insets/right.md) <small>read-only</small> | How much the right side takes up, in dp |
| [`bottom`](insets/bottom.md) <small>read-only</small> | How much the bottom side takes up, in dp |

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    console.log(bars.left, bars.top, bars.right, bars.bottom);
  });
});
```

**Result**: When started in portrait on a Pixel 6 (Android 17), the four numbers printed are 0, about 48.76, 0 and 24.

## Corresponding Android API

`android.graphics.Insets`. The four Java fields `left`, `top`, `right` and `bottom` are integer pixels; in JS they are dp, already converted with the activity's density, and can be fractional.

## See also

- [`WindowInsets`](window-insets.md): each window insets entry is an `Insets`
- [`WindowInsetsAnimation`](window-insets-animation.md): the upper and lower bounds of an animation
- [Units](units.md): dp
