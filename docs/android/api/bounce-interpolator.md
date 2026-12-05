---
type: reference
native: android.view.animation.BounceInterpolator
status: partial
---

# `BounceInterpolator`

**`BounceInterpolator`** 表示到终点时弹几下的速度曲线：值像落地的球一样碰到终点、弹起、再落下，幅度越来越小。

弹起时值小于 1，不会超过终点。曲线是几段抛物线拼起来的，用的是近似的常数，所以在 1 时不正好是 1，是 1.0000545。

它适合掉下来、落到位置上的东西。

**继承关系**：[`BaseInterpolator`](base-interpolator.md) → `BounceInterpolator`

## 构造函数

[`BounceInterpolator()`](bounce-interpolator/constructor.md)

创建一个弹跳的插值器。不收参数。

## 实例方法

继承 [`BaseInterpolator`](base-interpolator.md) 的 [`getInterpolation()`](base-interpolator/getinterpolation.md)。没有可读的属性，建出来就不能改。

## 示例

```js
const bounce = new BounceInterpolator();
console.log(bounce.getInterpolation(1));
```

**结果**：控制台输出 `1.0000545` 附近的数（按 32 位浮点数算）。

## 对应的 Android API

`new BounceInterpolator()`。

## 参见

- [`BaseInterpolator`](base-interpolator.md)：全部插值器
- [`OvershootInterpolator`](overshoot-interpolator.md)：冲过终点一次再回来
- [让视图动起来](../guides/animation.md#改变速度曲线)
