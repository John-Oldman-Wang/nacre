---
type: reference
native: "android.view.View#canScrollVertically"
---

# `View`: `canScroll()` method

The **`canScroll()`** method returns whether the view can keep scrolling in a direction.

## Syntax

```
canScroll(direction)
```

### Parameters

**`direction`**

The direction, one of the following strings:

| Value | What it asks |
| --- | --- |
| `'up'` | Whether it can still scroll up: there is content above that isn't revealed yet |
| `'down'` | Whether it can still scroll down: there is content below that isn't revealed yet |
| `'left'` | Whether it can still scroll left |
| `'right'` | Whether it can still scroll right |

### Return value

A boolean, or `null`.

- `true`: it can still scroll in this direction.
- `false`: it has reached the end, or this view doesn't scroll in this direction. For example, a vertically scrolling [`ScrollView`](../scroll-view.md) asked about `'right'` gives `false`.
- `null` when the view is free.

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'canScroll': 1 argument required, but only 0 present.`
- A wrong direction: `canScroll has no value "forward"; expected one of: up / down / left / right`. It is checked while the view is free too.

## Description

On a `ScrollView`: `canScroll('up')` is `false` when scrolled to the very top, `canScroll('down')` is `false` when scrolled to the very bottom, and in the middle both are `true`.

## Examples

```js
const scroller = new ScrollView();
scroller.addEventListener('scroll', () => {
  if (scroller.canScroll('down') === false) {
    console.log('Reached the bottom');
  }
});
```

**Effect**: After `scroller` is in an activity, when the user scrolls to the very bottom, the console prints `Reached the bottom`.

## Corresponding Android API

`View.canScrollVertically(int)` and `canScrollHorizontally(int)`. Java uses the sign for the direction: `canScrollVertically(1)` is written as `canScroll('down')`, and `canScrollVertically(-1)` as `canScroll('up')`.

## See also

- [`scroll`](scroll-event.md) event
- [`scrollY`](scrolly.md)
