---
type: reference
native: UIScrollView.maximumZoomScale
---

# `UIScrollView`：`maximumZoomScale` 属性

**`maximumZoomScale`** 属性是允许放到的最大比例。

## 值

数，是比例，没有单位。

- 可读，可写。
- 默认值是 `1`（实测）。最小和最大都是 `1` 时不能缩放。
- 写进去读得回来（实测）。
- 要缩放，还要设 [`viewForZooming`](viewforzooming.md)。
- 比它大的缩放比例被限制成它：最大是 `4` 时写 `zoomScale = 10`，读出 `4`（实测）。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const scroller = new UIScrollView();
scroller.maximumZoomScale = 4;
console.log(scroller.maximumZoomScale);
```

**结果**：输出 `4`。

## 对应的 iOS API

`UIScrollView.maximumZoomScale`。

## 参见

- [`viewForZooming`](viewforzooming.md)
- [`setZoomScale()`](setzoomscale.md)
- [`zoomToRect()`](zoomtorect.md)
