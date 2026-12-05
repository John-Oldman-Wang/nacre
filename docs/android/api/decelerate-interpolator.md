---
type: reference
native: android.view.animation.DecelerateInterpolator
status: partial
---

# `DecelerateInterpolator`

**`DecelerateInterpolator`** 表示越来越慢的速度曲线：开始时最快，结束时慢下来。

曲线是 1 − (1 − t)<sup>2 × factor</sup>，`t` 是时间的进度。`factor` 默认是 1；`factor` 越大，开始越快、结尾停得越缓。

它适合进入屏幕的东西：快速出现，慢慢停到位置上。

**继承关系**：[`BaseInterpolator`](base-interpolator.md) → `DecelerateInterpolator`

## 构造函数

[`DecelerateInterpolator()`](decelerate-interpolator/constructor.md)

创建一个越来越慢的插值器，`factor` 可以不给。

## 实例方法

继承 [`BaseInterpolator`](base-interpolator.md) 的 [`getInterpolation()`](base-interpolator/getinterpolation.md)。没有可读的属性，建出来就不能改。

## 示例

```js
console.log(new DecelerateInterpolator().getInterpolation(0.5));
console.log(new DecelerateInterpolator({ factor: 2 }).getInterpolation(0.5));
```

**结果**：控制台先输出 `0.75`，再输出 `0.9375`。时间过了一半，值已经走了四分之三（`factor` 是 2 时走了十六分之十五）。

## 对应的 Android API

`new DecelerateInterpolator()` 和 `new DecelerateInterpolator(float factor)`。JS 里 `factor` 写在 options 里。

## 参见

- [`BaseInterpolator`](base-interpolator.md)：全部插值器
- [`AccelerateInterpolator`](accelerate-interpolator.md)：反过来，越来越快
- [让视图动起来](../guides/animation.md#改变速度曲线)
