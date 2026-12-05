---
type: reference
native: "android.graphics.drawable.ColorDrawable#ColorDrawable(int)"
---

# `ColorDrawable()` 构造函数

**`ColorDrawable()`** 构造函数创建一个 [`ColorDrawable`](../color-drawable.md)：一块纯色。

## 语法

```
new ColorDrawable()
new ColorDrawable(color)
```

### 参数

**`color`**

可选。[颜色](../colors.md)字符串，比如 `'#336699'`、`'rgba(0, 0, 0, 0.5)'`。不给时是全透明的 `'#00000000'`。

### 返回值

一个新的 `ColorDrawable`。它的 [`color`](color.md) 读回的是给的那个字符串，[`alpha`](../drawable/alpha.md) 是 `1`。

### 异常

**`TypeError`**

`color` 不是合法的颜色，比如 `'#GGG'`、`'red'`、`null`：`Failed to construct 'ColorDrawable': "#GGG" is not a valid color`。

## 示例

```js
const blue = new ColorDrawable('rgb(0, 0, 255)');
const clear = new ColorDrawable();
console.log(blue.color, clear.color);
```

**结果**：控制台输出 `rgb(0, 0, 255) #00000000`。

```js
try {
  new ColorDrawable('#GGG');
} catch (err) {
  console.log(String(err));
}
```

**结果**：控制台输出 `TypeError: Failed to construct 'ColorDrawable': "#GGG" is not a valid color`。

## 对应的 Android API

`new ColorDrawable(int)` 和 `new ColorDrawable()`。颜色写成 CSS 的字符串，8 位十六进制的透明度在最后，见[颜色](../colors.md)。

## 参见

- [`color`](color.md)：建好之后改颜色
