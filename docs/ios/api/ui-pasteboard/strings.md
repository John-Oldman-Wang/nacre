---
type: reference
native: UIPasteboard.strings
---

# `UIPasteboard`：`strings` 属性

**`strings`** 属性是剪贴板里全部的文字，一条一个。读它取出内容，写它替换内容。

## 值

字符串的数组，或者 `null`。

- 可读，可写。
- 读：每条有文字的条目给一个元素，顺序和条目一样。剪贴板里没有文字时是 `null`。
- 写一个数组：替换剪贴板里原有的全部内容，一个元素放成一条，[`numberOfItems`](numberofitems.md) 等于数组的长度。
- 写 `null`、`undefined` 或空数组 `[]`：清空剪贴板。
- 每次读得到一个新数组，改它不影响剪贴板。

> **注意**：内容来自别的 App 时，读 `strings` 会弹出系统提示，用户回应之前这一行不返回。见[读取时的系统提示](../ui-pasteboard.md#读取时的系统提示)。只想知道有没有文字，读 [`hasStrings`](hasstrings.md)。

### 写错时

- 元素不是字符串时按 `String()` 转换，比如 `[1, true]` 写成 `['1', 'true']`；`null` 和 `undefined` 元素转成空字符串。
- 写的不是数组（也不是 `null`）抛 `TypeError`，剪贴板不变。比如写一个字符串：`strings must be an array of strings, got "alpha"`。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.strings = ['alpha', 'beta'];
console.log(scratch.numberOfItems, scratch.strings, scratch.string);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `2 ["alpha", "beta"] alpha`。

## 对应的 iOS API

`UIPasteboard.strings`。

## 参见

- [`string`](string.md)：只读写第一条
- [`items`](items.md)：一条里同时放文字和别的表示
