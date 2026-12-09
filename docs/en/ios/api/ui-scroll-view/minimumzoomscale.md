---
type: reference
native: UIScrollView.minimumZoomScale
---

# `UIScrollView`: `minimumZoomScale` property

The **`minimumZoomScale`** property is the minimum scale it may be zoomed out to.

## Value

A number; a ratio with no unit.

- Readable and writable.
- Defaults to `1` (verified by testing). When both minimum and maximum are `1`, it cannot zoom.
- What is written reads back (verified by testing).
- Zooming also needs [`viewForZooming`](viewforzooming.md) to be set.
- Smaller zoom scales are clamped to it: with a minimum of `0.5`, `setZoomScale(0.1)` reads back `0.5` (verified by testing).
- No change event: only the app's own code changes it.

## Examples

```js
const scroller = new UIScrollView();
scroller.minimumZoomScale = 0.5;
console.log(scroller.minimumZoomScale);
```

**Result**: logs `0.5`.

## Corresponding iOS API

`UIScrollView.minimumZoomScale`.

## See also

- [`viewForZooming`](viewforzooming.md)
- [`setZoomScale()`](setzoomscale.md)
- [`zoomToRect()`](zoomtorect.md)
