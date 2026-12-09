---
type: reference
native: "-[UIScrollView zoomToRect:animated:]"
---

# `UIScrollView`：`zoomToRect()` 方法

**`zoomToRect()`** 方法缩放到让指定的矩形占满可视区。

## 语法

```
zoomToRect(rect)
zoomToRect(rect, { animated })
```

### 参数

**`rect`**

要占满可视区的矩形，[`CGRect`](../structs.md) 或普通对象 `{ x, y, width, height }`，单位是 [pt](../units.md)，坐标系是要缩放的那个子视图的。

**`options.animated`**

布尔，可以不传，不传是 `false`。`true` 时缩放有动画，依次派发 [`zoombegin`](zoombegin-event.md)、[`zoom`](zoom-event.md)、[`zoomend`](zoomend-event.md)；`false` 时立刻缩放，只派发 `zoom`（实测）。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

`rect` 不是矩形（实测）。

## 说明

- 缩放的是 [`viewForZooming`](viewforzooming.md)。没有设它时这个方法不起作用。
- 缩放到让矩形整个露出来的比例，受 [`minimumZoomScale`](minimumzoomscale.md) 和 [`maximumZoomScale`](maximumzoomscale.md) 限制。可视区 300 × 400 pt 时传 120 × 160 pt 的矩形，缩放到 `2.5`（实测）。

## 示例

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

**效果**：滚动视图放进页面之后，动画放大到 `2` 倍，`picture` 左上角 150 × 200 pt 的范围占满可视区（实测）。

## 对应的 iOS API

`-[UIScrollView zoomToRect:animated:]`。

## 参见

- [`setZoomScale()`](setzoomscale.md)
- [`viewForZooming`](viewforzooming.md)
