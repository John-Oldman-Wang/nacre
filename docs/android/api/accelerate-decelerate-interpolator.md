---
type: reference
native: android.view.animation.AccelerateDecelerateInterpolator
status: partial
---

# `AccelerateDecelerateInterpolator`

**`AccelerateDecelerateInterpolator`** 表示先加速后减速的速度曲线：两头慢，中间快。

曲线是半个余弦：cos((t + 1)π) / 2 + 0.5，`t` 是时间的进度。它关于中点对称，`t` 是 0.5 时值也是 0.5。

动画的 `interpolator` 是 `null` 时用的就是这条曲线，所以多数时候不用自己建它。

**继承关系**：[`BaseInterpolator`](base-interpolator.md) → `AccelerateDecelerateInterpolator`

## 构造函数

[`AccelerateDecelerateInterpolator()`](accelerate-decelerate-interpolator/constructor.md)

创建一个先加速后减速的插值器。不收参数。

## 实例方法

继承 [`BaseInterpolator`](base-interpolator.md) 的 [`getInterpolation()`](base-interpolator/getinterpolation.md)。没有可读的属性，建出来就不能改。

## 示例

```js
const ease = new AccelerateDecelerateInterpolator();
console.log(ease.getInterpolation(0.5), ease.getInterpolation(0.25));
```

**结果**：控制台输出 `0.5` 和 `0.1464…`：前四分之一的时间只走了约 15%。

## 对应的 Android API

`new AccelerateDecelerateInterpolator()`。Java 的 `ValueAnimator` 不设插值器时默认也是它。

## 参见

- [`BaseInterpolator`](base-interpolator.md)：全部插值器
- [让视图动起来](../guides/animation.md#改变速度曲线)
