---
type: reference
native: "android.graphics.drawable.RippleDrawable#RippleDrawable(ColorStateList,Drawable,Drawable)"
---

# `RippleDrawable()` 构造函数

**`RippleDrawable()`** 构造函数用一个颜色创建一个 [`RippleDrawable`](../ripple-drawable.md)：按下时的水波，没有底，没有遮罩。

## 语法

```
new RippleDrawable(color)
```

### 参数

**`color`**

水波的[颜色](../colors.md)字符串，必须给。通常用半透明的颜色，比如 `'#00000020'`，水波下面的内容还看得见。

多传的参数被忽略：`new RippleDrawable('#000', content)` 不会把 `content` 设上，底要另外写 [`content`](content.md)。

### 返回值

一个新的 `RippleDrawable`。[`color`](color.md) 读回的是给的字符串，[`radius`](radius.md)、[`content`](content.md)、[`mask`](mask.md) 都是 `null`。

### 异常

**`TypeError`**

- 一个参数都没传：`Failed to construct 'RippleDrawable': 1 argument required, but only 0 present.`
- `color` 不是合法的颜色：`Failed to construct 'RippleDrawable': "nope" is not a valid color`。

## 示例

```js
const ripple = new RippleDrawable('#00000040');
console.log(ripple.color, ripple.content, ripple.radius);
```

**结果**：控制台输出 `#00000040 null null`。

## 对应的 Android API

`new RippleDrawable(ColorStateList color, Drawable content, Drawable mask)`。这里只收颜色，`content` 和 `mask` 建好之后用属性写；颜色写成 CSS 的字符串，不用 `ColorStateList`。

## 参见

- [`content`](content.md)、[`mask`](mask.md)
