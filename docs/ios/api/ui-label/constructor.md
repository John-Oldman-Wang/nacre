---
type: reference
native: "-[UILabel init]"
---

# `UILabel()` 构造函数

**`UILabel()`** 构造函数创建一个标签。

## 语法

```
new UILabel()
```

### 参数

无。

### 返回值

新建的 `UILabel`：

- [`text`](text.md) 是 `null`。
- `frame` 是 `(0, 0, 0, 0)`。
- 没有父视图。

用约束定位时不用给宽高，标签按文字算出自己的大小；用 `frame` 定位时要给宽高，否则看不到文字，见[固有尺寸](../ui-label.md#固有尺寸)。

### 异常

无。

## 说明

可以用 `class … extends UILabel` 继承，系统不调用子类覆写的方法，见[继承原生类](../native-classes.md#继承原生类)。

## 示例

```js
const label = new UILabel();
console.log(label.text);
label.text = '你好';
console.log(label.text);
```

**结果**：依次输出 `null`、`你好`。

## 对应的 iOS API

`[[UILabel alloc] init]`。

## 参见

- [`text`](text.md)
- [显示文字](../../guides/labels.md)
