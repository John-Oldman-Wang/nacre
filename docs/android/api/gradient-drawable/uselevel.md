---
type: reference
native: "android.graphics.drawable.GradientDrawable#setUseLevel"
---

# `GradientDrawable`：`useLevel` 属性

**`useLevel`** 属性表示渐变是否按 `Drawable` 的级别（level）缩放。没有渐变时它不起作用。

## 值

布尔值。

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`false`：渐变照常画满。
- `true` 时渐变在屏幕上的样子**未在真机验证**。

### 写错时

不报错。值按真假值转换。

## 示例

```js
const bg = new GradientDrawable();
bg.colors = ['#000000', '#ffffff'];
console.log(bg.useLevel);
```

**结果**：控制台输出 `false`。

## 对应的 Android API

`GradientDrawable.setUseLevel(boolean)` 和 `getUseLevel()`。

## 参见

- [`colors`](colors.md)：渐变的颜色
