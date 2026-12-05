---
type: reference
native: "android.view.ScaleGestureDetector#getTimeDelta"
---

# `ScaleGestureEvent`: `timeDelta` property

The read-only **`timeDelta`** property is how much time has passed from the previous step to this one, in milliseconds.

## Value

A number, 0 or greater.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- With it and `scaleFactor` you can compute how fast the scaling is.
- When created with [`new ScaleGestureEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  if (e.timeDelta > 0) {
    const perSecond = Math.pow(e.scaleFactor, 1000 / e.timeDelta);
    console.log('At this rate, scaling by', perSecond.toFixed(2), 'times per second');
  }
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, while scaling, each step prints the factor per second computed from how fast that step was.

## Corresponding Android API

`ScaleGestureDetector.getTimeDelta()`.

## See also

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
