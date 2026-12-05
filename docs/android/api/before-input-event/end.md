---
type: reference
native: "android.text.InputFilter#filter"
---

# `BeforeInputEvent`：`end` 属性

**`end`** 属性是这次修改要换掉的那一段在内容里结束的位置，不含这个位置。

## 值

整数，UTF-16 码元的下标，和 JS 字符串的下标一致。运行时派发的事件上是 0 或更大的数。

- 只读。给它赋值抛 `TypeError`。
- 在光标处插入文字、不换掉任何内容时，等于 [`start`](start.md)。
- 选中一段之后删除或者打字时，是选中范围的结束。`end - start` 是被换掉的长度。
- 用 [`new`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const field = new EditText();
field.addEventListener('beforeinput', (e) => {
  if (e.end > e.start && e.data === '') {
    console.log('要删掉：' + field.text.slice(e.start, e.end));
  }
});
```

**效果**：放进页面后，用户输入 `hello`、选中 `el` 再按删除键，控制台输出 `要删掉：el`。

## 对应的 Android API

`InputFilter.filter()` 的参数 `dend`。

## 参见

- [`start`](start.md)、[`data`](data.md)
- [`BeforeInputEvent`](../before-input-event.md)
