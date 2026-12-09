---
type: reference
native: UIScrollView.maximumZoomScale
---

# `UIScrollView`: `maximumZoomScale` property

The **`maximumZoomScale`** property is the maximum scale it may be zoomed in to.

## Value

A number; a ratio with no unit.

- Readable and writable.
- Defaults to `1` (verified by testing). When both minimum and maximum are `1`, it cannot zoom.
- What is written reads back (verified by testing).
- Zooming also needs [`viewForZooming`](viewforzooming.md) to be set.
- Larger zoom scales are clamped to it: with a maximum of `4`, writing `zoomScale = 10` reads back `4` (verified by testing).
- No change event: only the app's own code changes it.

## Examples

```js
const scroller = new UIScrollView();
scroller.maximumZoomScale = 4;
console.log(scroller.maximumZoomScale);
```

**Result**: logs `4`.

## Corresponding iOS API

`UIScrollView.maximumZoomScale`.

## See also

- [`viewForZooming`](viewforzooming.md)
- [`setZoomScale()`](setzoomscale.md)
- [`zoomToRect()`](zoomtorect.md)
