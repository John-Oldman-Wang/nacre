---
type: reference
native: "android.view.VelocityTracker#clear"
---

# `VelocityTracker`: `clear()` method

The **`clear()`** method forgets all the recorded data.

## Syntax

```
clear()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None.

## Description

- After it is called, [`getVelocity()`](getvelocity.md) returns `null` until events are handed to it again.
- You don't need to call it at the start of each gesture: when the `touchstart` of the first finger being pressed down is handed to [`addMovement()`](addmovement.md), it forgets the earlier data itself. Call it when a gesture is interrupted (a `touchcancel` is received) and you don't want this gesture's data to remain for the next read.

## Examples

```js
const card = new TextView();
const tracker = new VelocityTracker();
card.addEventListener('touchmove', (e) => tracker.addMovement(e));
card.addEventListener('touchcancel', () => {
  tracker.clear();
  console.log(tracker.getVelocity());
});
```

**Effect**: After `card` is put in a [`ScrollView`](../scroll-view.md), pressing on it and swiping up prints `null` in the console when the gesture is taken away by the `ScrollView`.

## Corresponding Android API

`VelocityTracker.clear()`.

## See also

- [`addMovement()`](addmovement.md)
