---
type: reference
native: "android.widget.EditText#setText"
---

# `EditText`：`text` 属性

**`text`** 属性是输入框里的内容。用户打字、删除都会改它，代码也可以写它。

## 值

字符串。

- 可读：是。输入框在页面上时，读到的是屏幕上现在的内容。从页面上拿下来之后，读到的是拿下来那一刻的内容，放回页面时这份内容还在。
- 可写：是。视图自由时也能写。
- 默认值：`''`（空字符串）。
- 用代码写不派发 [`beforeinput`](beforeinput-event.md) 和 [`input`](input-event.md)。这两个事件只在用户改内容时派发。
- 写完之后光标回到开头：[`selection`](selection.md) 变成 `{ start: 0, end: 0 }`。视图自由时写也一样。要把光标放到末尾，接着写 `selection`，见下面的示例。
- 用代码写的内容不受 [`maxLength`](maxlength.md) 限制，不会被截短。
- 用代码写的内容不受 [`inputType`](inputtype.md) 限制：`inputType` 是 `'number'` 时写 `'a1b2'`，内容就是 `'a1b2'`。
- [`hint`](hint.md) 不算内容：显示着提示时，`text` 读到的是 `''`。
- 用户改了内容时派发 `input`。用代码写的不派发事件。

### 写错时

不报错。值按 `String()` 转成字符串：`field.text = 5` 读回 `'5'`。`null` 和 `undefined` 得到空字符串。

## 示例

### 写入内容，把光标放到末尾

```js
const field = new EditText();
field.text = '张三';
field.selection = { start: field.text.length, end: field.text.length };
console.log(field.text, field.selection.start);
```

**结果**：控制台输出 `张三 2`。放进页面、拿到焦点之后，用户接着打的字加在「张三」后面。

### 用代码写的内容不截短

```js
const field = new EditText();
field.maxLength = 2;
field.text = 'abcdef';
console.log(field.text);
```

**结果**：控制台输出 `abcdef`。`maxLength` 只限制用户的输入。

## 对应的 Android API

`EditText.setText(CharSequence)` 和 `getText()`。Java 的 `getText()` 返回 `Editable`，这里是字符串。Java 里 `setText()` 之后光标也在开头。用代码写内容时，Java 的 `TextWatcher` 和 `InputFilter` 会被调用，这里的 `beforeinput`、`input` 不派发。

## 参见

- [`selection`](selection.md)：光标的位置和选中的范围
- [`input`](input-event.md)：用户改了内容
- [`TextView` 的 `text`](../text-view/text.md)
- [做一个输入框](../../guides/text-input.md#读出和写入内容)
