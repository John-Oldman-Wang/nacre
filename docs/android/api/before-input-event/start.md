---
type: reference
native: "android.text.InputFilter#filter"
---

# `BeforeInputEvent`：`start` 属性

**`start`** 属性是这次修改要换掉的那一段在内容里从哪里开始。

## 值

整数，UTF-16 码元的下标，和 JS 字符串的下标一致。运行时派发的事件上是 0 或更大的数。

- 只读。给它赋值抛 `TypeError`。
- 在光标处打字时，是光标的位置，和 [`end`](end.md) 相等。
- 选中一段之后删除或者打字时，是选中范围的开始。
- 用 [`new`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const field = new EditText();
field.addEventListener('beforeinput', (e) => {
  console.log('从第 ' + e.start + ' 个字开始改');
});
```

**效果**：放进页面后，在空的输入框里打第一个字，控制台输出 `从第 0 个字开始改`；接着打第二个字，输出 `从第 1 个字开始改`。

## 对应的 Android API

`InputFilter.filter()` 的参数 `dstart`。

## 参见

- [`end`](end.md)、[`data`](data.md)
- [`BeforeInputEvent`](../before-input-event.md)
