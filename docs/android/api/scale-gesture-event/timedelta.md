---
type: reference
native: "android.view.ScaleGestureDetector#getTimeDelta"
---

# `ScaleGestureEvent`：`timeDelta` 属性

**`timeDelta`** 只读属性是这一步离上一步过了多少时间，单位是毫秒。

## 值

数，0 或更大。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 用它和 `scaleFactor` 可以算缩放得多快。
- 用 [`new ScaleGestureEvent()`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  if (e.timeDelta > 0) {
    const perSecond = Math.pow(e.scaleFactor, 1000 / e.timeDelta);
    console.log('照这个速度，每秒缩放', perSecond.toFixed(2), '倍');
  }
});
scaler.view = area;
```

**效果**：`area` 放进页面后，缩放时每一步输出按这一步的快慢算出的每秒倍数。

## 对应的 Android API

`ScaleGestureDetector.getTimeDelta()`。

## 参见

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
