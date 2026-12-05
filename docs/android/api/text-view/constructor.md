---
type: reference
native: "android.widget.TextView#TextView(Context)"
---

# `TextView()` 构造函数

**`TextView()`** 构造函数创建一个自由的 [`TextView`](../text-view.md)：文字是空的，还不属于任何页面。

## 语法

```
new TextView()
```

### 参数

无。多传的参数被忽略。

### 返回值

一个新的 `TextView`。它的每个属性都是默认值，`activity` 和 `parent` 是 `null`。

### 异常

无。

## 说明

建出来的视图是[自由](../native-classes.md#视图建出来是自由的)的：可以写文字、字号、颜色，加监听器，加进别的视图；放进页面之后才在屏幕上显示。

## 示例

```js
const label = new TextView();
label.text = '你好';
console.log(label.activity, label.text);
```

**结果**：控制台输出 `null 你好`。

## 对应的 Android API

`new TextView(context)`。JS 里不传 `Context`：视图放进哪个页面，就在哪个页面上建出原生的视图。建的时候不带系统主题的样式。

## 参见

- [原生类](../native-classes.md#视图建出来是自由的)：自由和挂上
- [`text`](text.md)：设文字
