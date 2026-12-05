---
type: reference
native: "android.view.VelocityTracker#obtain"
---

# `VelocityTracker()` constructor

The **`VelocityTracker()`** constructor creates a [`VelocityTracker`](../velocity-tracker.md) that hasn't recorded any data yet.

## Syntax

```
new VelocityTracker()
```

### Parameters

None. Extra arguments are ignored.

### Return value

A new `VelocityTracker`. Before any event is handed to it, [`getVelocity()`](getvelocity.md) returns `null`.

### Exceptions

Called as a function, without `new`: throws `TypeError`.

## Description

It doesn't belong to any view or activity, and can be created and used even when there is no activity. A `VelocityTracker` can be used repeatedly: each time the `touchstart` of the first finger being pressed down is handed to it, it automatically forgets the data of the previous gesture.

It is reclaimed automatically once there are no references to it, and needs no manual release.

## Examples

```js
const tracker = new VelocityTracker();
console.log(tracker.getVelocity());
```

**Result**: The console prints `null`: there is no data yet.

## Corresponding Android API

`VelocityTracker.obtain()`. You don't need to call `recycle()` after use.

## See also

- [`addMovement()`](addmovement.md): hand touch events to it
- [`getVelocity()`](getvelocity.md): read the velocity
