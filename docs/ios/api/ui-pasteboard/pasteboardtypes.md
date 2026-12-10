---
type: reference
native: UIPasteboard.pasteboardTypes
---

# `UIPasteboard`：`pasteboardTypes` 属性

**`pasteboardTypes`** 属性是第一条内容有哪几种表示，每种是一个类型标识符。它只查询，不取内容，不会弹出系统提示。

## 值

字符串的数组。

- 只读。给它赋值抛 `TypeError`。
- 每个元素是一个类型标识符，比如 `'public.utf8-plain-text'`、`'public.html'`，见[条目和类型](../ui-pasteboard.md#条目和类型)。
- 只看第一条。别的条目有哪几种表示，用 [`pasteboardTypesForItemSet()`](pasteboardtypesforitemset.md)。
- 剪贴板是空的时候是空数组 `[]`。
- 数组的顺序由系统决定，不保证和写入时一样；写入 `'public.html'` 等格式时，系统还可能自动补出 `'public.rtf'` 等衍生表示。
- 每次读得到一个新数组，改它不影响剪贴板。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.items = [{ 'public.utf8-plain-text': 'hello', 'public.html': '<b>hello</b>' }];
console.log(scratch.pasteboardTypes.includes('public.html'));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `true`（数组里同时包含 `'public.utf8-plain-text'` 及系统衍生出的 RTF 表示）。

## 对应的 iOS API

`UIPasteboard.pasteboardTypes`。

## 参见

- [`containsPasteboardTypes()`](containspasteboardtypes.md)：只问有没有某几种
