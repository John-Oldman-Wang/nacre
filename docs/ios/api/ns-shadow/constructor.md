---
type: reference
native: "-[NSShadow init]"
---

# `NSShadow()` 构造函数

**`NSShadow()`** 构造函数创建一个文字阴影。

## 语法

```
new NSShadow()
```

### 参数

无。

### 返回值

新建的 `NSShadow`：[`shadowOffset`](shadowoffset.md) 是 `(0, 0)`，[`shadowBlurRadius`](shadowblurradius.md) 是 `0`，[`shadowColor`](shadowcolor.md) 是三分之一不透明的黑色。

### 异常

无。

## 说明

可以用 `class … extends NSShadow` 继承，系统不调用子类覆写的方法，见[继承原生类](../native-classes.md#继承原生类)。

## 示例

```js
const shadow = new NSShadow();
console.log(shadow.shadowOffset.width, shadow.shadowOffset.height, shadow.shadowBlurRadius);
```

**结果**：控制台输出 `0 0 0`。

## 对应的 iOS API

`[[NSShadow alloc] init]`。

## 参见

- [`NSShadow`](../ns-shadow.md)
