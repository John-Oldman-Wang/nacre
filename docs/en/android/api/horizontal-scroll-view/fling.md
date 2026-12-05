---
type: reference
native: "android.widget.HorizontalScrollView#fling"
---

# `HorizontalScrollView`: `fling()` method

The **`fling()`** method makes a `HorizontalScrollView` scroll away at an initial velocity and then slow to a stop, like the user flicking a finger quickly.

## Syntax

```
fling(velocityX)
```

### Parameters

**`velocityX`**

The initial velocity, in dp/second. A positive number scrolls right (content on the right is revealed), a negative number scrolls left. Converted with `Number()`.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'fling': 1 argument required, but only 0 present.`
- Not a finite number: for example `fling: expected a finite number, got NaN`.

**`DOMException`**

`name` is `InvalidStateError`: the `HorizontalScrollView` is free, not in an activity. `Failed to execute 'fling': the view is not attached to an activity`

## Description

- [`scroll`](../view/scroll-event.md) is dispatched many times along the way.
- It stops when it reaches the end of the content.

## Examples

```js
const strip = new HorizontalScrollView();
const flingButton = new TextView();
flingButton.text = 'Fling';
flingButton.addEventListener('click', () => {
  strip.fling(2000);
});
```

**Effect**: After `strip` and `flingButton` are both in an activity, tapping "Fling" scrolls `strip` to the right for a distance, slower and slower, and then it stops.

## Corresponding Android API

`HorizontalScrollView.fling(int velocityX)`. Java uses pixels/second; JS uses dp/second.

## See also

- [`smoothScrollTo()`](smoothscrollto.md): scroll to a specific position
- [`scroll`](../view/scroll-event.md) event
