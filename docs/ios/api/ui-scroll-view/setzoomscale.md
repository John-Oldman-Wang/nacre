---
type: reference
native: "-[UIScrollView setZoomScale:animated:]"
---

# `UIScrollView`：`setZoomScale()` 方法

**`setZoomScale()`** 方法改缩放比例，可以带动画。

## 语法

```
setZoomScale(scale)
setZoomScale(scale, { animated })
```

### 参数

**`scale`**

缩放比例，数，没有单位。超出 [`minimumZoomScale`](minimumzoomscale.md) 到 [`maximumZoomScale`](maximumzoomscale.md) 的范围时被限制在范围内：最小是 `0.5` 时传 `0.1`，缩放到 `0.5`（实测）。

**`options.animated`**

布尔，可以不传，不传是 `false`。`true` 时缩放有动画，依次派发 [`zoombegin`](zoombegin-event.md)、[`zoom`](zoom-event.md)、[`zoomend`](zoomend-event.md)；`false` 时立刻缩放，只派发 `zoom`（实测）。

### 返回值

无（`undefined`）。

### 异常

无。

## 说明

- 缩放的是 [`viewForZooming`](viewforzooming.md)。没有设它时这个方法不起作用，[`zoomScale`](zoomscale.md) 还是 `1`（实测）。
- 不带动画时，调用返回后 `zoomScale` 已经是新的值，缩放视图的 `frame` 和 [`contentSize`](contentsize.md) 也已经变了（实测）。

## 示例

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

**结果**：输出 `2 600 600`：视图放大到两倍，内容区跟着变大（实测）。

## 对应的 iOS API

`-[UIScrollView setZoomScale:animated:]`。

## 参见

- [`zoomScale`](zoomscale.md)
- [`viewForZooming`](viewforzooming.md)
