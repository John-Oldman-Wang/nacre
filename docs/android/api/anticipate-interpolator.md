---
type: reference
native: android.view.animation.AnticipateInterpolator
status: partial
---

# `AnticipateInterpolator`

**`AnticipateInterpolator`** 表示先往回退一点再向前的速度曲线：值先朝反方向走一小段，再加速走到终点。

曲线是 t² × ((tension + 1) × t − tension)，`t` 是时间的进度。开头一段的值小于 0。`tension` 默认是 2，越大往回退得越多；是 0 时不往回退，曲线是 t³。

它让动作有一个蓄力的过程：比如卡片向右滑走之前先往左缩一下。

**继承关系**：[`BaseInterpolator`](base-interpolator.md) → `AnticipateInterpolator`

## 构造函数

[`AnticipateInterpolator()`](anticipate-interpolator/constructor.md)

创建一个先往回退的插值器，`tension` 可以不给。

## 实例方法

继承 [`BaseInterpolator`](base-interpolator.md) 的 [`getInterpolation()`](base-interpolator/getinterpolation.md)。没有可读的属性，建出来就不能改。

## 示例

```js
console.log(new AnticipateInterpolator().getInterpolation(0.5));
console.log(new AnticipateInterpolator({ tension: 3 }).getInterpolation(0.5));
```

**结果**：控制台先输出 `-0.125`，再输出 `-0.25`。时间过了一半时，值还在起点的反方向。

## 对应的 Android API

`new AnticipateInterpolator()` 和 `new AnticipateInterpolator(float tension)`。JS 里 `tension` 写在 options 里。

## 参见

- [`BaseInterpolator`](base-interpolator.md)：全部插值器
- [`OvershootInterpolator`](overshoot-interpolator.md)：冲过终点再回来
- [`AnticipateOvershootInterpolator`](anticipate-overshoot-interpolator.md)：两头都有
- [让视图动起来](../guides/animation.md#改变速度曲线)
