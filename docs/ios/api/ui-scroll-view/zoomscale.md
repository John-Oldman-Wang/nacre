---
type: reference
native: UIScrollView.zoomScale
---

# `UIScrollView`：`zoomScale` 属性

**`zoomScale`** 属性是当前的缩放比例。`1` 是原始大小，`2` 是放大一倍。

## 值

数，是比例，没有单位。

- 可读，可写。
- 默认值是 `1`（实测）。最小和最大都是 `1` 时不能缩放。
- 只有设了 [`viewForZooming`](viewforzooming.md) 才能缩放。没有设时写它不起作用，一直读出 `1`（实测）。
- 设了 `viewForZooming` 时，写进去读得回来（实测）。超出 [`minimumZoomScale`](minimumzoomscale.md) 到 [`maximumZoomScale`](maximumzoomscale.md) 的范围时被限制在范围内：最大是 `4` 时写 `10` 读出 `4`（实测）。
- 用户双指捏合时也会变。变了派发 [`zoom`](zoom-event.md) 事件。

## 示例

```js
const scroller = new UIScrollView();
scroller.minimumZoomScale = 0.5;
scroller.maximumZoomScale = 4;
console.log(scroller.zoomScale);
```

**结果**：输出 `1`。

## 对应的 iOS API

`UIScrollView.zoomScale`。

## 参见

- [`viewForZooming`](viewforzooming.md)
- [`setZoomScale()`](setzoomscale.md)
- [`zoomToRect()`](zoomtorect.md)
- [`zoom`](zoom-event.md) 事件
