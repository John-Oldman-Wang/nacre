---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onScroll"
---

# `GestureDetectorPanEvent`：`downEvent` 属性

**`downEvent`** 只读属性是这次拖动开始时，手指按下那一刻的触摸事件。

## 值

一个 [`MotionEvent`](../motion-event.md)，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它的 `type` 是 `'touchstart'`，位置是按下的位置，相对识别器所在的视图，单位是 dp。在 Pixel 6（Android 17）上实测，它的位置和视图上的 `touchstart` 一样。
- 系统没有按下那一刻的事件时是 `null`。
- 用 [`new GestureDetectorPanEvent()`](constructor.md) 创建时没给，是 `null`。

## 示例

```js
const area = new FrameLayout();
const detector = new GestureDetector();
detector.addEventListener('pan', (e) => {
  const down = e.downEvent;
  const now = e.motionEvent;
  if (down === null || now === null) return;
  const dx = now.pointers[0].x - down.pointers[0].x;
  const dy = now.pointers[0].y - down.pointers[0].y;
  console.log('从按下的地方走了', Math.hypot(dx, dy).toFixed(1), 'dp');
});
detector.view = area;
```

**效果**：`area` 放进页面后，手指拖动时，控制台输出手指离按下的位置多远。

## 对应的 Android API

`GestureDetector.OnGestureListener.onScroll(e1, e2, distanceX, distanceY)` 的 `e1`。Java 里它是可空的，这里没有时是 `null`。

## 参见

- [`GestureDetectorEvent`：`motionEvent`](../gesture-detector-event/motionevent.md)：这一次移动的触摸事件
- [`deltaX`](deltax.md)
