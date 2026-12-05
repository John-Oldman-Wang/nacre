---
type: reference
native: android.view.animation.LinearInterpolator
status: partial
---

# `LinearInterpolator`

**`LinearInterpolator`** 表示匀速的速度曲线：值的进度等于时间的进度。

动画用它时，值在每一段相同的时间里变化相同的量。`getInterpolation(t)` 返回 `t`。

要匀速，必须写它：动画的 `interpolator` 是 `null` 时用的是先加速后减速的曲线，不是匀速。

**继承关系**：[`BaseInterpolator`](base-interpolator.md) → `LinearInterpolator`

## 构造函数

[`LinearInterpolator()`](linear-interpolator/constructor.md)

创建一个匀速的插值器。不收参数。

## 实例方法

继承 [`BaseInterpolator`](base-interpolator.md) 的 [`getInterpolation()`](base-interpolator/getinterpolation.md)。没有可读的属性，建出来就不能改。

## 示例

```js
const linear = new LinearInterpolator();
const move = new ValueAnimator({ values: [0, 100], duration: 300, interpolator: linear });
move.currentPlayTime = 75;
console.log(linear.getInterpolation(0.25), move.animatedValue);
```

**结果**：控制台输出 `0.25 25`。

## 对应的 Android API

`new LinearInterpolator()`。Java 里给动画 `setInterpolator(null)` 也是匀速；JS 里 `null` 是先加速后减速，匀速要写 `new LinearInterpolator()`。

## 参见

- [`BaseInterpolator`](base-interpolator.md)：全部插值器
- [让视图动起来](../guides/animation.md#改变速度曲线)
