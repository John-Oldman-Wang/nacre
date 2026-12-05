---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onFling"
---

# `GestureDetectorFlingEvent`：`velocityY` 属性

**`velocityY`** 只读属性是手指抬起时在竖直方向上的速度，单位是 dp/秒，往下是正。

## 值

数，可以是负数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 往下是正数，往上是负数。
- 大小不超过 [`maximumFlingVelocity`](../view-configuration/maximumflingvelocity.md)。**未在真机验证。**
- 用 [`new GestureDetectorFlingEvent()`](constructor.md) 创建时没给，是 `0`。

验收用例里的快速滑动是水平的，`velocityY` 在竖直滑动时的数值**未在真机验证**。

## 示例

```js
const sheetArea = new FrameLayout();
const sheet = new View();
sheetArea.addView(sheet);
const detector = new GestureDetector();
detector.addEventListener('fling', (e) => {
  if (e.velocityY > 1000) {
    sheet.animate({ translationY: 600 }, { duration: 200 });
  }
});
detector.view = sheetArea;
```

**效果**：`sheetArea` 放进页面后，很快地往下甩（快于 1000 dp/秒），`sheet` 往下滑走 600 dp。屏幕上的样子**未在真机验证**。

## 对应的 Android API

`GestureDetector.OnGestureListener.onFling(e1, e2, velocityX, velocityY)` 的 `velocityY`。Java 是像素每秒，这里换成了 dp/秒。

## 参见

- [`velocityX`](velocityx.md)
- [单位](../units.md#速度dp-每秒)
