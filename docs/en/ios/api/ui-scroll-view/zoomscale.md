---
type: reference
native: UIScrollView.zoomScale
---

# `UIScrollView`: `zoomScale` property

The **`zoomScale`** property is the current zoom scale. `1` is the original size; `2` is twice as large.

## Value

A number; a ratio with no unit.

- Readable and writable.
- Defaults to `1` (verified by testing). When both minimum and maximum are `1`, it cannot zoom.
- Zooming works only once [`viewForZooming`](viewforzooming.md) is set. Without it, writing has no effect and it always reads `1` (verified by testing).
- With `viewForZooming` set, what is written reads back (verified by testing). Values outside [`minimumZoomScale`](minimumzoomscale.md) to [`maximumZoomScale`](maximumzoomscale.md) are clamped to the range: with a maximum of `4`, writing `10` reads back `4` (verified by testing).
- It also changes when the user pinches. When it changes, the [`zoom`](zoom-event.md) event fires.

## Examples

```js
const scroller = new UIScrollView();
scroller.minimumZoomScale = 0.5;
scroller.maximumZoomScale = 4;
console.log(scroller.zoomScale);
```

**Result**: logs `1`.

## Corresponding iOS API

`UIScrollView.zoomScale`.

## See also

- [`viewForZooming`](viewforzooming.md)
- [`setZoomScale()`](setzoomscale.md)
- [`zoomToRect()`](zoomtorect.md)
- The [`zoom`](zoom-event.md) event
