---
type: reference
native: "-[UIScrollView zoomToRect:animated:]"
---

# `UIScrollView`: `zoomToRect()` method

The **`zoomToRect()`** method zooms so that the given rectangle fills the visible area.

## Syntax

```
zoomToRect(rect)
zoomToRect(rect, { animated })
```

### Parameters

**`rect`**

The rectangle to fill the visible area, a [`CGRect`](../structs.md) or a plain object `{ x, y, width, height }`, in [pt](../units.md), in the coordinate system of the subview being zoomed.

**`options.animated`**

A boolean. Optional; omitted means `false`. With `true` the zoom is animated and fires [`zoombegin`](zoombegin-event.md), [`zoom`](zoom-event.md) and [`zoomend`](zoomend-event.md) in order; with `false` it zooms at once and fires only `zoom` (verified by testing).

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

`rect` is not a rectangle (verified by testing).

## Description

- What zooms is [`viewForZooming`](viewforzooming.md). Without it this method has no effect.
- It zooms to the scale at which the whole rectangle shows, limited by [`minimumZoomScale`](minimumzoomscale.md) and [`maximumZoomScale`](maximumzoomscale.md). With a 300 × 400 pt visible area, a 120 × 160 pt rectangle zooms to `2.5` (verified by testing).

## Examples

```js
const scroller = new UIScrollView();
scroller.frame = new CGRect(0, 100, 300, 400);
const picture = new UIView();
picture.frame = new CGRect(0, 0, 300, 400);
scroller.addSubview(picture);
scroller.contentSize = new CGSize(300, 400);
scroller.viewForZooming = picture;
scroller.maximumZoomScale = 4;
scroller.zoomToRect(new CGRect(0, 0, 150, 200), { animated: true });
```

**Effect**: once the scroll view is on a page, it animates to `2` times, and the 150 × 200 pt area at the top-left corner of `picture` fills the visible area (verified by testing).

## Corresponding iOS API

`-[UIScrollView zoomToRect:animated:]`.

## See also

- [`setZoomScale()`](setzoomscale.md)
- [`viewForZooming`](viewforzooming.md)
