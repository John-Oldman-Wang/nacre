---
type: reference
native: "android.widget.ScrollView#fling"
---

# `ScrollView`: `fling()` method

The **`fling()`** method makes the `ScrollView` scroll away with an initial velocity and then slowly come to a stop, the same as when the user flicks a finger quickly.

## Syntax

```
fling(velocityY)
```

### Parameters

**`velocityY`**

The initial velocity, in dp per second. A positive number scrolls down (the content below comes into view) and a negative number scrolls up. Converted with `Number()`.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- No argument is passed: `Failed to execute 'fling': 1 argument required, but only 0 present.`
- Not a finite number: for example `fling: expected a finite number, got NaN`.

**`DOMException`**

`name` is `InvalidStateError`: the `ScrollView` is free and has not been put in an activity. `Failed to execute 'fling': the view is not attached to an activity`

## Description

- [`scroll`](../view/scroll-event.md) is dispatched many times along the way.
- On a Pixel 6 (Android 17), an initial velocity of 2500 dp/s scrolls more than 100 dp.
- It stops when it reaches the end of the content.

## Examples

```js
const scroller = new ScrollView();
const flingButton = new TextView();
flingButton.text = 'Fling';
flingButton.addEventListener('click', () => {
  scroller.fling(2500);
});
```

**Effect**: After `scroller` and `flingButton` are both put in an activity, tapping "Fling" scrolls `scroller` down a distance, slower and slower, and then it stops.

## Corresponding Android API

`ScrollView.fling(int velocityY)`. Java uses pixels per second; JS uses dp per second.

## See also

- [`smoothScrollTo()`](smoothscrollto.md): scroll to a specific position
- The [`scroll`](../view/scroll-event.md) event
