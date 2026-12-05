---
type: reference
native: android.view.animation.AccelerateInterpolator
status: partial
---

# `AccelerateInterpolator`

**`AccelerateInterpolator`** 表示越来越快的速度曲线：开始时慢，结束时最快。

曲线是 t<sup>2 × factor</sup>，`t` 是时间的进度。`factor` 默认是 1，曲线是 t²；`factor` 越大，开始越慢、结束越陡。

它适合离开屏幕的东西：慢慢起步，加速离开，结束时不减速。

**继承关系**：[`BaseInterpolator`](base-interpolator.md) → `AccelerateInterpolator`

## 构造函数

[`AccelerateInterpolator()`](accelerate-interpolator/constructor.md)

创建一个越来越快的插值器，`factor` 可以不给。

## 实例方法

继承 [`BaseInterpolator`](base-interpolator.md) 的 [`getInterpolation()`](base-interpolator/getinterpolation.md)。没有可读的属性，建出来就不能改。

## 示例

```js
console.log(new AccelerateInterpolator().getInterpolation(0.5));
console.log(new AccelerateInterpolator({ factor: 2 }).getInterpolation(0.5));
```

**结果**：控制台先输出 `0.25`（0.5²），再输出 `0.0625`（0.5⁴）。

## 对应的 Android API

`new AccelerateInterpolator()` 和 `new AccelerateInterpolator(float factor)`。JS 里 `factor` 写在 options 里：`new AccelerateInterpolator({ factor: 2 })`。

## 参见

- [`BaseInterpolator`](base-interpolator.md)：全部插值器
- [`DecelerateInterpolator`](decelerate-interpolator.md)：反过来，越来越慢
- [让视图动起来](../guides/animation.md#改变速度曲线)
