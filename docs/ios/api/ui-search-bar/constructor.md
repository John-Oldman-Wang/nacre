---
type: reference
native: "-[UISearchBar init]"
---

# `UISearchBar()` 构造函数

**`UISearchBar()`** 构造函数创建一个搜索框。

## 语法

```
new UISearchBar()
```

### 参数

无。

### 返回值

新建的 `UISearchBar`。`frame` 是 0 × 0，[`text`](text.md) 是空串。它自己想要的高度是 64 pt，见[大小](../ui-search-bar.md#大小)。

### 异常

无。

## 说明

可以用 `class … extends UISearchBar` 继承，系统不调用子类覆写的方法，见[继承原生类](../native-classes.md#继承原生类)。

## 示例

```js
const search = new UISearchBar();
console.log(JSON.stringify(search.text));
console.log(search.intrinsicContentSize.height);
```

**结果**：依次输出 `""`、`64`。

## 对应的 iOS API

`[[UISearchBar alloc] init]`。

## 参见

- [大小](../ui-search-bar.md#大小)：新建的搜索框为什么看不见
