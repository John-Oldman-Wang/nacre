---
type: reference
native: UIPasteboard.URLs
---

# `UIPasteboard`：`URLs` 属性

**`URLs`** 属性是剪贴板里全部的网址，一条一个。读它取出内容，写它替换内容。

## 值

读出来是字符串的数组或 `null`；写的时候收字符串和 [`URL`](../url.md) 对象的数组，或者 `null`。

- 可读，可写。
- 读：每条有网址的条目给一个元素，是网址的完整写法。剪贴板里没有网址时是 `null`。
- 写一个数组：替换剪贴板里原有的全部内容，一个元素放成一条。字符串先按 `new URL()` 解析。
- 写 `null`、`undefined` 或空数组 `[]`：清空剪贴板。
- 每次读得到一个新数组，改它不影响剪贴板。

> **注意**：内容来自别的 App 时，读 `URLs` 会弹出系统提示，用户回应之前这一行不返回。见[读取时的系统提示](../ui-pasteboard.md#读取时的系统提示)。

### 写错时

- 有一个元素不是完整的网址，抛 `TypeError`，整次写入不生效，剪贴板不变：`URLs[1]: "not a url" is not a valid absolute URL`。
- 写的不是数组（也不是 `null`）抛 `TypeError`：`URLs must be an array of URLs or null, got …`。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.URLs = ['https://a.example/', new URL('https://b.example/x')];
console.log(scratch.numberOfItems, scratch.URLs);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `2 ["https://a.example/", "https://b.example/x"]`。

## 对应的 iOS API

`UIPasteboard.URLs`。ObjC 里是 `NSURL` 的数组，这里读出来是字符串的数组。

## 参见

- [`URL`](url.md)：只读写第一个
