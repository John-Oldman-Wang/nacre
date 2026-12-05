---
type: reference
native: "android.widget.EditText#setSelection"
---

# `EditText`：`selection` 属性

**`selection`** 属性是输入框里选中的范围。没有选中文字时，它表示光标的位置。

## 值

一个冻结的对象 `{ start, end }`：

| 字段 | 含义 |
| --- | --- |
| `start` | 选中的范围从哪里开始 |
| `end` | 选中的范围在哪里结束，不含这个位置 |

- 两个字段都是 UTF-16 码元的下标，和 JS 字符串的下标一致：`field.text.slice(start, end)` 就是选中的文字。
- `start` 等于 `end` 时没有选中文字，只有一个光标，光标在下标 `start` 的字符前面。
- 可读：是。读到的对象是冻结的，不能改它的字段；要改选区，写一个新的对象。输入框在页面上时，读到的是屏幕上现在的选区。从页面上拿下来之后，读到的是拿下来那一刻的选区。
- 可写：是。视图自由时也能写，放进页面后照样生效。
- 默认值：`{ start: 0, end: 0 }`。
- 写的时候，`start`、`end` 超过内容长度的部分改成内容的长度：内容是 `'hello'` 时写 `{ start: 3, end: 99 }`，读回 `{ start: 3, end: 5 }`。
- 两个字段按整数转换：`'1'` 得到 1，`4.7` 得到 4。
- 写 [`text`](text.md) 之后，选区回到 `{ start: 0, end: 0 }`。
- 选区变了时派发 [`selectionchange`](selectionchange-event.md)：用户打字、移动光标，以及用代码写 `selection`，都会派发。

### 写错时

下面几种情况抛异常，选区保持原来的值：

- 不是对象（数、字符串、`null`）：抛 `TypeError`，比如 `selection: expected an object like { start, end }, got 3`。
- 少了 `start` 或 `end`：抛 `TypeError`：`selection: start and end are both required`。
- `start` 或 `end` 转不成有限的数：抛 `TypeError`，比如 `selection.start: expected a finite number, got "abc"`。
- 有负数：抛 `RangeError`，比如 `selection: -1, 2 has a negative index`。
- `start` 比 `end` 大：抛 `RangeError`，比如 `selection: start 3 is after end 1`。

## 示例

### 读出选中的文字

```js
const field = new EditText();
field.text = 'hello world';
field.selection = { start: 0, end: 5 };
const { start, end } = field.selection;
console.log(field.text.slice(start, end));
```

**结果**：控制台输出 `hello`。

### 把光标放到末尾

```js
const field = new EditText();
field.text = '138';
const length = field.text.length;
field.selection = { start: length, end: length };
console.log(field.selection.start, field.selection.end);
```

**结果**：控制台输出 `3 3`。放进页面、拿到焦点之后，用户接着打的字加在末尾。

## 对应的 Android API

`EditText.setSelection(int, int)`、`getSelectionStart()` 和 `getSelectionEnd()`，这里合成一个属性。下标超出内容长度时，Java 抛异常，这里改成内容的长度。

## 参见

- [`selectionchange`](selectionchange-event.md)：选区变了
- [`text`](text.md)：写内容之后光标回到开头
- [做一个输入框](../../guides/text-input.md#光标和选中的文字)
