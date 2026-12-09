---
type: reference
native: UIScrollView.minimumZoomScale
---

# `UIScrollView`：`minimumZoomScale` 属性

**`minimumZoomScale`** 属性是允许缩到的最小比例。

## 值

数，是比例，没有单位。

- 可读，可写。
- 默认值是 `1`（实测）。最小和最大都是 `1` 时不能缩放。
- 写进去读得回来（实测）。
- 要缩放，还要设 [`viewForZooming`](viewforzooming.md)。
- 比它小的缩放比例被限制成它：最小是 `0.5` 时 `setZoomScale(0.1)`，读出 `0.5`（实测）。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const scroller = new UIScrollView();
scroller.minimumZoomScale = 0.5;
console.log(scroller.minimumZoomScale);
```

**结果**：输出 `0.5`。

## 对应的 iOS API

`UIScrollView.minimumZoomScale`。

## 参见

- [`viewForZooming`](viewforzooming.md)
- [`setZoomScale()`](setzoomscale.md)
- [`zoomToRect()`](zoomtorect.md)
