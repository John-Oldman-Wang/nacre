---
type: reference
native: "android.graphics.drawable.ColorDrawable#setColor"
---

# `ColorDrawable`：`color` 属性

**`color`** 属性是 [`ColorDrawable`](../color-drawable.md) 填的颜色。

## 值

[颜色](../colors.md)字符串。

- 可读：是。读回的是写进去的字符串，空格和大小写都不变：写 `'RGB(1, 2, 3)'` 读回 `'RGB(1, 2, 3)'`。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：构造时给的颜色；构造时没给是 `'#00000000'`（全透明）。
- 读回的颜色不乘 [`alpha`](../drawable/alpha.md)：改了 `alpha` 之后，`color` 还是原来写的。

### 写错时

不抛异常。控制台输出一条警告，值不变：

```
[Nacre] color: "#GGG" is not a valid color, ignored
```

`'red'`、`'#12345'`、`'hsl(0 100% 50%)'`、`'rgb(1, 2)'`、空串、`null`、数字也都是写错，处理方式一样。

## 示例

```js
const fill = new ColorDrawable();
fill.color = '#ff000080';
console.log(fill.color);
fill.color = '#GGG';
console.log(fill.color);
```

**结果**

- 控制台先输出 `#ff000080`：半透明的红色，透明度在最后两位。
- 再输出警告 `[Nacre] color: "#GGG" is not a valid color, ignored`。
- 最后输出 `#ff000080`，颜色没变。

## 对应的 Android API

`ColorDrawable.setColor(int)` 和 `getColor()`。Java 的 `getColor()` 会把 `setAlpha()` 的透明度乘进去；这里读回写进去的字符串。

## 参见

- [颜色](../colors.md)：能写哪些颜色
- [`Drawable`：`alpha`](../drawable/alpha.md)
