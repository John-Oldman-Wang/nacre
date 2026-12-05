---
type: reference
native: "android.text.TextWatcher#afterTextChanged"
---

# `EditText`：`input` 事件

**`input`** 事件在用户改了输入框的内容之后派发。

## 语法

```
field.addEventListener('input', (event) => { })
```

## 事件对象

[`Event`](../../../api/event.md)。`type` 是 `'input'`，`target` 是这个输入框。不能取消。

事件对象不带内容。改完的内容从 [`field.text`](text.md) 读。

## 什么时候派发

- 用户打字、删除、粘贴改了内容之后派发。
- 不在修改的当场派发：系统改完内容、当前正在执行的代码结束之后，才执行监听器。监听器里读到的 `field.text` 是执行时的内容。
- 用代码写 `text` 不派发。
- 要在修改做之前拦下它，用 [`beforeinput`](beforeinput-event.md)。
- 视图自由时就能加监听器，放进页面后开始收到。

## 示例

```js
const field = new EditText();
const counter = new TextView();
field.maxLength = 140;
counter.text = '0 / 140';
field.addEventListener('input', () => {
  counter.text = field.text.length + ' / 140';
});
```

**效果**：两个视图放进页面后，用户每改一次内容，`counter` 显示现在的字数，比如 `12 / 140`。

## 对应的 Android API

`TextView.addTextChangedListener()` 装的 `TextWatcher` 的 `afterTextChanged()`。Java 里用代码 `setText()` 也会调它；这里用代码写 `text` 不派发 `input`。

## 参见

- [`beforeinput`](beforeinput-event.md)：修改之前
- [`text`](text.md)：读内容
- [做一个输入框](../../guides/text-input.md#每次输入之后做事)
