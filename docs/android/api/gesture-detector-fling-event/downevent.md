---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onFling"
---

# `GestureDetectorFlingEvent`：`downEvent` 属性

**`downEvent`** 只读属性是这次快速滑动开始时，手指按下那一刻的触摸事件。

## 值

一个 [`MotionEvent`](../motion-event.md)，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它的 `type` 是 `'touchstart'`，位置是按下的位置，相对识别器所在的视图，单位是 dp。
- 系统没有按下那一刻的事件时是 `null`。
- 用 [`new GestureDetectorFlingEvent()`](constructor.md) 创建时没给，是 `null`。

## 示例

```js
const area = new FrameLayout();
const detector = new GestureDetector();
detector.addEventListener('fling', (e) => {
  const down = e.downEvent;
  const up = e.motionEvent;
  if (down === null || up === null) return;
  console.log('从按下到抬起用了', Math.round(up.eventTime - down.eventTime), '毫秒');
});
detector.view = area;
```

**效果**：`area` 放进页面后，很快地滑一下，控制台输出从按下到抬起用了多少毫秒。

## 对应的 Android API

`GestureDetector.OnGestureListener.onFling(e1, e2, velocityX, velocityY)` 的 `e1`。

## 参见

- [`GestureDetectorEvent`：`motionEvent`](../gesture-detector-event/motionevent.md)：抬起的触摸事件
