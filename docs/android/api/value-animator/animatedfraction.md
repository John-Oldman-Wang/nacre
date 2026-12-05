---
type: reference
native: "android.animation.ValueAnimator#getAnimatedFraction"
---

# `ValueAnimator`：`animatedFraction` 属性

**`animatedFraction`** 只读属性是动画当前的进度，已经经过了速度曲线（[`interpolator`](interpolator.md)）。

## 值

数，是一个比例。

- 可读：是。每次读都是系统此刻的值。
- 可写：否。给它赋值抛 `TypeError`。
- 一遍的开头是 0，结尾是 1。
- 匀速时它等于时间的进度：300 毫秒的动画播到 150 毫秒时是 0.5。
- 速度曲线会冲过头或先往回走时（[`OvershootInterpolator`](../overshoot-interpolator.md)、[`AnticipateInterpolator`](../anticipate-interpolator.md)），它可以小于 0 或大于 1。
- 值是按 32 位浮点数算的，可能和十进制的数差一点点。

## 示例

```js
const seek = new ValueAnimator({ values: [0, 100], duration: 300, interpolator: new LinearInterpolator() });
seek.currentPlayTime = 150;
console.log(seek.animatedFraction);
```

**结果**：控制台输出 `0.5`。

## 对应的 Android API

`ValueAnimator.getAnimatedFraction()`。Java 的 `setCurrentFraction()` 在 JS 里写成 [`currentPlayTime`](currentplaytime.md)：`currentPlayTime = duration × 进度`。

## 参见

- [`animatedValue`](animatedvalue.md)：按进度算出的值
- [`BaseInterpolator.getInterpolation()`](../base-interpolator/getinterpolation.md)：时间的进度换成值的进度
