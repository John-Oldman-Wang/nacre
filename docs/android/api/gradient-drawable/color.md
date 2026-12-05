---
type: reference
native: "android.graphics.drawable.GradientDrawable#setColor"
---

# `GradientDrawable`：`color` 属性

**`color`** 属性是 [`GradientDrawable`](../gradient-drawable.md) 的纯色填充。

## 值

[颜色](../colors.md)字符串，或者 `null`。

- 可读：是。读回的是写进去的字符串，空格和大小写都不变。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`null`，没有纯色填充。
- 写一个颜色时，渐变 [`colors`](colors.md) 变成 `null`：纯色和渐变只能有一种。
- 写 `null` 只去掉纯色。正在用渐变时写 `color = null`，渐变不受影响。
- 填充只在形状里面，边框画在形状的边上，见 [`strokeWidth`](strokewidth.md)。

### 写错时

不抛异常。控制台输出一条警告，值不变，`colors` 也不变：

```
[Nacre] color: "green" is not a valid color, ignored
```

`undefined` 得到 `null`。

## 示例

```js
const bg = new GradientDrawable();
bg.colors = ['#ff0000', '#0000ff'];
bg.color = '#00ff00';
console.log(bg.color, bg.colors);
```

**结果**：控制台输出 `#00ff00 null`。写了纯色之后，渐变被去掉。

## 对应的 Android API

`GradientDrawable.setColor(int)` 和 `getColor()`（Java 返回 `ColorStateList`）。颜色写成 CSS 的字符串，见[颜色](../colors.md)。

## 参见

- [`colors`](colors.md)：渐变填充
- [纯色和渐变只能有一种](../gradient-drawable.md#纯色和渐变只能有一种)
