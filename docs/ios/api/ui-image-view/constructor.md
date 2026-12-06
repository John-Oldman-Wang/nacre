---
type: reference
native: "-[UIImageView init]"
---

# `UIImageView()` 构造函数

**`UIImageView()`** 构造函数创建一个没有图片的图片视图。

## 语法

```
new UIImageView()
```

### 参数

无。

### 返回值

新建的 `UIImageView`。[`image`](image.md) 是 `null`，位置是 `(0, 0)`，宽高是 0。

用约束定位时不用给宽高，视图和图片一样大；用 `frame` 定位时要给宽高，否则看不到图片，见[图片视图的大小](../ui-image-view.md#图片视图的大小)。

### 异常

无。

## 说明

可以用 `class … extends UIImageView` 继承，系统不调用子类覆写的方法，见[继承原生类](../native-classes.md#继承原生类)。

## 示例

```js
const avatar = new UIImageView();
console.log(avatar.image);
```

**结果**：控制台输出 `null`。

## 对应的 iOS API

`[[UIImageView alloc] init]`。

## 参见

- [`image`](image.md)
