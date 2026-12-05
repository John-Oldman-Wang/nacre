---
type: reference
native: android.view.animation.PathInterpolator
status: partial
---

# `PathInterpolator`

**`PathInterpolator`** 表示一条三次贝塞尔曲线的速度曲线，和 CSS 的 `cubic-bezier()` 一样。

曲线从 (0, 0) 到 (1, 1)，形状由两个控制点 (`x1`, `y1`) 和 (`x2`, `y2`) 决定，横轴是时间的进度，纵轴是值的进度。CSS 和设计工具里的 `cubic-bezier(x1, y1, x2, y2)` 可以照抄成 `new PathInterpolator({ x1, y1, x2, y2 })`。

`x1`、`x2` 必须在 0 到 1 之间，`y1`、`y2` 不限：`y` 超出 0 到 1 时，曲线会冲过终点或先往回退。

内置的几条曲线不够用时用它：设计稿给了一条曲线，就照着写。

**继承关系**：[`BaseInterpolator`](base-interpolator.md) → `PathInterpolator`

## 构造函数

[`PathInterpolator()`](path-interpolator/constructor.md)

用两个控制点创建一条曲线，四个成员都必须给。

## 实例方法

继承 [`BaseInterpolator`](base-interpolator.md) 的 [`getInterpolation()`](base-interpolator/getinterpolation.md)。没有可读的属性，建出来就不能改。

## 示例

```js
const standard = new PathInterpolator({ x1: 0.4, y1: 0, x2: 0.2, y2: 1 });
console.log(standard.getInterpolation(0), standard.getInterpolation(1));
console.log(standard.getInterpolation(0.5) > 0.5);
```

**结果**：控制台先输出 `0 1`，再输出 `true`：这条曲线起步慢、后面快，时间过了一半，值已经走了一半以上。

## 对应的 Android API

`new PathInterpolator(float controlX1, float controlY1, float controlX2, float controlY2)`。JS 里四个数写在 options 里。

## 参见

- [`BaseInterpolator`](base-interpolator.md)：全部插值器
- [让视图动起来](../guides/animation.md#改变速度曲线)
