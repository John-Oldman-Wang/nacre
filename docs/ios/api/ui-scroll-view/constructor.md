---
type: reference
native: "-[UIScrollView init]"
---

# `UIScrollView()` 构造函数

**`UIScrollView()`** 构造函数创建一个滚动视图。

## 语法

```
new UIScrollView()
```

### 参数

无。

### 返回值

新建的 `UIScrollView`。大小是 0，内容区也是 0，位置和大小要用约束或 `frame` 确定。

### 异常

无。

## 说明

可以用 `class … extends UIScrollView` 继承，系统不调用子类覆写的方法，见[继承原生类](../native-classes.md#继承原生类)。

## 示例

```js
const scroller = new UIScrollView();
console.log(scroller.contentSize.width, scroller.contentSize.height);
```

**结果**：输出 `0 0`。

## 对应的 iOS API

`[[UIScrollView alloc] init]`。

## 参见

- [做一个能滚动的页面](../../guides/scrolling.md)
