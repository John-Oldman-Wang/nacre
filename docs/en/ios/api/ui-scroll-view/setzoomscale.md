---
type: reference
native: "-[UIScrollView setZoomScale:animated:]"
---

# `UIScrollView`: `setZoomScale()` method

The **`setZoomScale()`** method changes the zoom scale, optionally animated.

## Syntax

```
setZoomScale(scale)
setZoomScale(scale, { animated })
```

### Parameters

**`scale`**

The zoom scale, a number with no unit. Values outside [`minimumZoomScale`](minimumzoomscale.md) to [`maximumZoomScale`](maximumzoomscale.md) are clamped to the range: with a minimum of `0.5`, passing `0.1` zooms to `0.5` (verified by testing).

**`options.animated`**

A boolean. Optional; omitted means `false`. With `true` the zoom is animated and fires [`zoombegin`](zoombegin-event.md), [`zoom`](zoom-event.md) and [`zoomend`](zoomend-event.md) in order; with `false` it zooms at once and fires only `zoom` (verified by testing).

### Return value

None (`undefined`).

### Exceptions

None.

## Description

- What zooms is [`viewForZooming`](viewforzooming.md). Without it this method has no effect, and [`zoomScale`](zoomscale.md) stays `1` (verified by testing).
- Without animation, by the time the call returns `zoomScale` already holds the new value, and the zoom view's `frame` and [`contentSize`](contentsize.md) have already changed (verified by testing).

## Examples

```js
const scroller = new UIScrollView();
const picture = new UIView();
picture.frame = new CGRect(0, 0, 300, 400);
scroller.addSubview(picture);
scroller.viewForZooming = picture;
scroller.minimumZoomScale = 0.5;
scroller.maximumZoomScale = 4;
scroller.setZoomScale(2);
console.log(scroller.zoomScale, picture.frame.width, scroller.contentSize.width);
```

**Result**: logs `2 600 600`: the view is zoomed to twice its size and the content area grows with it (verified by testing).

## Corresponding iOS API

`-[UIScrollView setZoomScale:animated:]`.

## See also

- [`zoomScale`](zoomscale.md)
- [`viewForZooming`](viewforzooming.md)
