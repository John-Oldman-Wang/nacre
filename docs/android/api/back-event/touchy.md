---
type: reference
native: "androidx.activity.BackEventCompat#getTouchY"
---

# `BackEvent`：`touchY` 属性

**`touchY`** 只读属性是返回手势中手指在窗口里的纵坐标，单位是 [dp](../units.md)。

## 值

数（dp），或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 从窗口的上边量起。
- 按返回键时没有手指，是 `null`。
- 在 Pixel 6（Android 17，屏幕 411×914 dp）上，手指在屏幕高度的一半往里滑，`backstart` 的 `touchY` 是 457.14 dp。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backstart', (ev) => {
    const height = activity.configuration.screenHeight;
    if (ev.touchY === null || height === null) return;
    console.log(ev.touchY < height / 2 ? '上半屏' : '下半屏');
  });
});
```

**效果**：从边缘往里滑时，控制台输出手指在屏幕的上半还是下半。按返回键时什么都不输出。

## 对应的 Android API

`BackEventCompat.getTouchY()`。Java 给的是像素，这里换成了 dp。`getSwipeEdge()` 是 `EDGE_NONE`（按返回键）时，这里是 `null`。

## 参见

- [`touchX`](touchx.md)
- [`BackEvent`](../back-event.md)
- [单位](../units.md)
