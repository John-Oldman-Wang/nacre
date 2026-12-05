---
type: reference
native: "android.widget.EditText#EditText(Context)"
---

# `EditText()` 构造函数

**`EditText()`** 构造函数创建一个自由的 [`EditText`](../edit-text.md)：内容是空的，还不属于任何页面。

## 语法

```
new EditText()
```

### 参数

无。多传的参数被忽略。

### 返回值

一个新的 `EditText`。它的每个属性都是默认值，`activity` 和 `parent` 是 `null`。

### 异常

无。

## 说明

建出来的输入框是[自由](../native-classes.md#视图建出来是自由的)的：可以写提示、键盘的种类、字号，加监听器，加进别的视图；放进页面之后才在屏幕上显示，用户才能点它、往里面打字。

建出来的输入框没有背景，内边距是 0。外观用 `background` 和四个内边距设，见指南[做一个输入框](../../guides/text-input.md#新建的输入框是什么样)。

有三个继承来的属性，默认值和别的视图不一样：[`isClickable`](../view/isclickable.md) 和 [`isLongClickable`](../view/islongclickable.md) 是 `true`，[`focusable`](../view/focusable.md) 是 `'focusableInTouchMode'`。所以用户点它就能拿到焦点，不需要另外设置。

## 示例

```js
const field = new EditText();
console.log(field.activity, field.text === '', field.focusable);
```

**结果**：控制台输出 `null true focusableInTouchMode`。

## 对应的 Android API

`new EditText(context)`。JS 里不传 `Context`：输入框放进哪个页面，就在哪个页面上建出原生的输入框。建的时候不带系统主题的样式，只保留了「用手指点能拿到焦点」这一项。

## 参见

- [原生类](../native-classes.md#视图建出来是自由的)：自由和挂上
- [做一个输入框](../../guides/text-input.md)
