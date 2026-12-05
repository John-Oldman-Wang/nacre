---
type: reference
native: "android.widget.TextView#onSelectionChanged"
---

# `EditText`：`selectionchange` 事件

**`selectionchange`** 事件在输入框的光标移动或者选中的范围变了之后派发。

## 语法

```
field.addEventListener('selectionchange', (event) => { })
```

## 事件对象

[`Event`](../../../api/event.md)。`type` 是 `'selectionchange'`，`target` 是这个输入框。不能取消。

事件对象不带选区。现在的选区从 [`field.selection`](selection.md) 读。

## 什么时候派发

- 用户打字、删除让光标动了之后。
- 用户移动光标、拖动选中的范围之后。
- 用代码写 `selection` 之后。
- 不在变化的当场派发：当前正在执行的代码结束之后，才执行监听器。监听器里读到的是执行时的选区。
- 视图自由时就能加监听器，放进页面后开始收到。

## 示例

```js
const field = new EditText();
const status = new TextView();
field.addEventListener('selectionchange', () => {
  const { start, end } = field.selection;
  status.text = start === end ? '光标在第 ' + start + ' 个字后面' : '选中了 ' + (end - start) + ' 个字';
});
```

**效果**：两个视图放进页面后，用户移动光标或者选中文字时，`status` 跟着显示光标的位置或者选中了几个字。

## 对应的 Android API

`TextView.onSelectionChanged(int, int)`。Java 里只有子类覆写这个方法才能知道选区变了；这里是一个事件，不用写子类。

## 参见

- [`selection`](selection.md)：读写选区
- [做一个输入框](../../guides/text-input.md#光标和选中的文字)
