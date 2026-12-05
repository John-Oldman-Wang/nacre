---
type: reference
native: "android.graphics.drawable.GradientDrawable#GradientDrawable()"
---

# `GradientDrawable()` 构造函数

**`GradientDrawable()`** 构造函数创建一个 [`GradientDrawable`](../gradient-drawable.md)：一个矩形，没有填充、没有圆角、没有边框。

## 语法

```
new GradientDrawable()
```

### 参数

无。多传的参数被忽略：`new GradientDrawable('leftRight', ['#000', '#fff'])` 和 `new GradientDrawable()` 一样，方向和颜色都是默认值。

### 返回值

一个新的 `GradientDrawable`，每个属性都是默认值：

| 属性 | 默认值 |
| --- | --- |
| `shape` | `'rectangle'` |
| `color`、`colors` | `null` |
| `gradientType` | `'linearGradient'` |
| `orientation` | `'topBottom'` |
| `gradientCenterX`、`gradientCenterY` | `0.5` |
| `gradientRadius` | `null` |
| `cornerRadius` | `0` |
| `cornerRadii` | `null` |
| `innerRadius`、`thickness` | `null` |
| `innerRadiusRatio` | `3` |
| `thicknessRatio` | `9` |
| `useLevel` | `false` |
| `intrinsicWidth`、`intrinsicHeight` | `null` |
| `strokeWidth`、`strokeDashWidth`、`strokeDashGap` | `0` |
| `strokeColor` | `'#000000'` |
| `alpha` | `1` |

### 异常

无。

## 示例

```js
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.cornerRadius = 12;
console.log(bg.shape, bg.cornerRadius);
```

**结果**：控制台输出 `rectangle 12`。

## 对应的 Android API

`new GradientDrawable()`。Java 的 `GradientDrawable(Orientation, int[])` 在这里写成建好之后设 [`orientation`](orientation.md) 和 [`colors`](colors.md)。

## 参见

- [`GradientDrawable`](../gradient-drawable.md)：全部属性
