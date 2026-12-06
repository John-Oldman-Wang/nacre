---
type: reference
native: "-[CAGradientLayer init]"
---

# `CAGradientLayer()` 构造函数

**`CAGradientLayer()`** 构造函数创建一个渐变图层。

## 语法

```
new CAGradientLayer()
```

### 参数

无。

### 返回值

新建的 `CAGradientLayer`：`frame` 是 `(0, 0, 0, 0)`，[`colors`](colors.md) 是空数组，从上到下的直线渐变。设好颜色和 `frame` 并加到父图层下面才看得见。

### 异常

无。

## 说明

可以用 `class … extends CAGradientLayer` 继承，系统不调用子类覆写的方法，见[继承原生类](../native-classes.md#继承原生类)。

## 示例

```js
const gradient = new CAGradientLayer();
console.log(gradient.colors.length, gradient.type);
```

**结果**：控制台输出 `0 axial`。

## 对应的 iOS API

`[CAGradientLayer layer]`。

## 参见

- [`colors`](colors.md)
