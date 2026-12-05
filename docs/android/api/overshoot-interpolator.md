---
type: reference
native: android.view.animation.OvershootInterpolator
status: partial
---

# `OvershootInterpolator`

**`OvershootInterpolator`** 表示冲过终点再回来的速度曲线：值先超过终点，再退回终点停下。

曲线是 (t − 1)² × ((tension + 1) × (t − 1) + tension) + 1，`t` 是时间的进度。结尾前一段的值大于 1，最后回到 1。`tension` 默认是 2，越大冲得越远；是 0 时不冲过头。

它适合弹出来的东西：放大到比目标大一点，再缩回目标大小。

**继承关系**：[`BaseInterpolator`](base-interpolator.md) → `OvershootInterpolator`

## 构造函数

[`OvershootInterpolator()`](overshoot-interpolator/constructor.md)

创建一个冲过头再回来的插值器，`tension` 可以不给。

## 实例方法

继承 [`BaseInterpolator`](base-interpolator.md) 的 [`getInterpolation()`](base-interpolator/getinterpolation.md)。没有可读的属性，建出来就不能改。

## 示例

```js
const pop = new OvershootInterpolator();
console.log(pop.getInterpolation(0.8) > 1, pop.getInterpolation(1));
```

**结果**：控制台输出 `true 1`。

## 对应的 Android API

`new OvershootInterpolator()` 和 `new OvershootInterpolator(float tension)`。JS 里 `tension` 写在 options 里。

## 参见

- [`BaseInterpolator`](base-interpolator.md)：全部插值器
- [`AnticipateInterpolator`](anticipate-interpolator.md)：先往回退
- [`BounceInterpolator`](bounce-interpolator.md)：到终点时弹几下
- [让视图动起来](../guides/animation.md#改变速度曲线)
