---
type: reference
native: UIPasteboard.generalPasteboard
---

# `UIPasteboard.generalPasteboard` 静态属性

**`UIPasteboard.generalPasteboard`** 静态属性是整个系统共用的剪贴板。

## 值

`UIPasteboard`。

- 只读。
- 每次读得到同一个对象。
- `UIPasteboard` 不能用 `new` 创建。系统剪贴板从这里取，App 自己的剪贴板用 [`pasteboardWithName()`](pasteboardwithname.md)、[`pasteboardWithUniqueName()`](pasteboardwithuniquename.md) 取。`new UIPasteboard()` 抛 `TypeError: Illegal constructor: UIPasteboard is created by the runtime, not by new`。

## 示例

```js
const pasteboard = UIPasteboard.generalPasteboard;
console.log(pasteboard === UIPasteboard.generalPasteboard);
```

**结果**：输出 `true`。

## 对应的 iOS API

`UIPasteboard.generalPasteboard`。

## 参见

- [`UIPasteboard`](../ui-pasteboard.md)
