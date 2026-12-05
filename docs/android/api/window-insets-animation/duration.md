---
type: reference
native: "android.view.WindowInsetsAnimation#getDurationMillis"
---

# `WindowInsetsAnimation`：`duration` 属性

**`duration`** 只读属性是这一次动画的时长，单位是毫秒。

## 值

数，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 同一次动画从头到尾不变。
- 动画跟着手指走、没有固定的时长时是 `null`，比如用返回手势收起键盘。

在 Pixel 6（Android 17，动画时长缩放是 1，Gboard）上量到的：

| 动画 | `duration` |
| --- | --- |
| 键盘弹出 | 285 |
| 键盘收起 | 285 |
| 键盘弹着时把屏幕横过来 | 200 |
| 用返回手势收起键盘 | `null` |

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    const animation = ev.animation;
    if (animation === null) return;
    console.log(animation.duration === null ? '跟着手指走' : animation.duration + ' 毫秒');
  });
});
```

**结果**：在 Pixel 6 上点输入框弹出键盘，输出 `285 毫秒`；用返回手势收起键盘，输出 `跟着手指走`。

## 对应的 Android API

`WindowInsetsAnimation.getDurationMillis()`。Java 给 -1 的，这里是 `null`。

## 参见

- [`fraction`](fraction.md)：按时间走了多少
- [`WindowInsetsAnimation`](../window-insets-animation.md)
