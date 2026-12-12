---
type: reference
native: UIPasteboard.colors
---

# `UIPasteboard`：`colors` 属性

**`colors`** 属性是剪贴板里全部的颜色，一条一个。读它取出内容，写它替换内容。

## 值

读出来是颜色字符串的数组或 `null`；写的时候收颜色字符串和 [`UIColor`](../ui-color.md) 的数组，或者 `null`。

- 可读，可写。
- 读：每条有颜色的条目给一个元素，字符串的规则和 [`color`](color.md) 一样。剪贴板里没有颜色时是 `null`。
- 写一个数组：替换剪贴板里原有的全部内容，一个颜色放成一条。
- 写 `null`、`undefined` 或空数组 `[]`：清空剪贴板。
- 每次读得到一个新数组，改它不影响剪贴板。

> **注意**：内容来自别的 App 时，读 `colors` 会弹出系统提示，用户回应之前这一行不返回。见[读取时的系统提示](../ui-pasteboard.md#读取时的系统提示)。

### 写错时

- 有一个元素不是合法的颜色（包括 `null`）：不抛异常，控制台打一条警告，整次写入不生效，剪贴板不变。比如 `['#000000', 'nope']` 打出 `[Nacre] colors: "nope" is not a valid color, ignored`。
- 写的不是数组（也不是 `null`）抛 `TypeError`：`colors must be an array of colors or null, got …`。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.colors = ['#112233', '#445566'];
console.log(scratch.numberOfItems, scratch.colors);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `2 ["#112233", "#445566"]`。

## 对应的 iOS API

`UIPasteboard.colors`。ObjC 里是 `UIColor` 的数组，这里读出来是颜色字符串的数组。

## 参见

- [`color`](color.md)：只读写第一个
