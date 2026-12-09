---
type: reference
native: UIScrollView.pinchGestureRecognizer
---

# `UIScrollView`: `pinchGestureRecognizer` property

The **`pinchGestureRecognizer`** property is the gesture recognizer the scroll view uses to recognize two-finger pinches.

## Value

A [`UIPinchGestureRecognizer`](../ui-gesture-recognizer.md), or `null`.

- Read-only. Assigning to it throws `TypeError`.
- It may be `null` when zooming is not possible (minimum and maximum scale both `1`). The acceptance tests accept either.
- When [`minimumZoomScale`](minimumzoomscale.md) is smaller than [`maximumZoomScale`](maximumzoomscale.md) it isn't `null`, whether or not [`viewForZooming`](viewforzooming.md) is set (verified by testing). Without `viewForZooming` it exists, but pinching doesn't zoom.

## Examples

```js
const scroller = new UIScrollView();
scroller.minimumZoomScale = 0.5;
scroller.maximumZoomScale = 4;
console.log(scroller.pinchGestureRecognizer === null);
```

**Result**: logs `false` (verified by testing, with the scroll view on a page that is showing).

## Corresponding iOS API

`UIScrollView.pinchGestureRecognizer`.

## See also

- [`zoomScale`](zoomscale.md)
- [`viewForZooming`](viewforzooming.md)
