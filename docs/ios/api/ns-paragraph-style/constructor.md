---
type: reference
native: "-[NSParagraphStyle init]"
---

# `NSParagraphStyle()` 构造函数

**`NSParagraphStyle()`** 构造函数创建一个默认的段落样式。它的属性全部只读。

## 语法

```
new NSParagraphStyle()
```

### 参数

无。

### 返回值

新建的 `NSParagraphStyle`，值和 [`NSParagraphStyle.defaultParagraphStyle`](defaultparagraphstyle.md) 相同。

要设值，用 [`new NSMutableParagraphStyle()`](../ns-mutable-paragraph-style/constructor.md)。

### 异常

无。

## 说明

可以用 `class … extends NSParagraphStyle` 继承，系统不调用子类覆写的方法，见[继承原生类](../native-classes.md#继承原生类)。

## 示例

```js
const style = new NSParagraphStyle();
console.log(style.alignment, style.lineSpacing);
```

**结果**：控制台输出 `natural 0`。

## 对应的 iOS API

`[[NSParagraphStyle alloc] init]`。

## 参见

- [`NSMutableParagraphStyle()`](../ns-mutable-paragraph-style/constructor.md)
