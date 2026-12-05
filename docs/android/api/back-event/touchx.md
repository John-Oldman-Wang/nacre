---
type: reference
native: "androidx.activity.BackEventCompat#getTouchX"
---

# `BackEvent`：`touchX` 属性

**`touchX`** 只读属性是返回手势中手指在窗口里的横坐标，单位是 [dp](../units.md)。

## 值

数（dp），或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 从窗口的左边量起。
- 按返回键时没有手指，是 `null`。
- 在 Pixel 6（Android 17，屏幕 411×914 dp）上，从左边缘往里滑，系统认出返回手势时的 `backstart` 的 `touchX` 是 41.14 dp；之后每个 `backprogress` 的 `touchX` 都在屏幕的宽度里。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backprogress', (ev) => {
    if (ev.touchX === null) return;
    console.log('手指在', Math.round(ev.touchX), 'dp');
  });
});
```

**效果**：从左边缘往里滑时，控制台一行行输出手指的横坐标（dp）。

## 对应的 Android API

`BackEventCompat.getTouchX()`。Java 给的是像素，这里换成了 dp。`getSwipeEdge()` 是 `EDGE_NONE`（按返回键）时，这里是 `null`。

## 参见

- [`touchY`](touchy.md)
- [`BackEvent`](../back-event.md)
- [单位](../units.md)
