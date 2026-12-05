---
type: reference
native: "android.view.WindowInsetsAnimation#getFraction"
---

# `WindowInsetsAnimation`：`fraction` 属性

**`fraction`** 只读属性是这一次动画按时间走了多少，从 0 到 1。

## 值

0 到 1 之间的数，没有单位。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 每个事件派发之前更新成那一刻的值。拿着动画对象在别处读，读到的是最近一次事件时的值。
- 在 Pixel 6（Android 17，Gboard）上，键盘弹出时 `prepare`、`start` 时是 0，每一帧不减，`end` 时是 1。
- 动画被放弃时 `end` 的 `fraction` 也是 1：用返回手势收起键盘、划到一半放弃时就是这样（手动试的）。所以 `fraction` 是 1 不说明边衬到了终点，`end` 之后读一次 `activity.windowInsets`。

`fraction` 是按时间匀速走的。边衬这一帧实际到了哪，按 [`interpolatedFraction`](interpolatedfraction.md) 算，或者直接读 `windowinsetsanimationprogress` 事件的 `windowInsets`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    for (const animation of ev.animations) {
      console.log(animation.fraction.toFixed(2));
    }
  });
});
```

**结果**：点输入框弹出键盘时，每一帧输出一个从 0 往 1 增大的数。

## 对应的 Android API

`WindowInsetsAnimation.getFraction()`。

## 参见

- [`interpolatedFraction`](interpolatedfraction.md)：按系统的速度曲线走了多少
- [`duration`](duration.md)
