---
type: reference
native: UIPasteboard.name
---

# `UIPasteboard`：`name` 属性

**`name`** 属性是剪贴板的名字。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 系统剪贴板的名字是 `'com.apple.UIKit.pboard.general'`。
- 用 [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md) 建的，是建的时候给的名字。
- 用 [`UIPasteboard.pasteboardWithUniqueName()`](pasteboardwithuniquename.md) 建的，是系统起的名字，每个都不一样。
- 名字不会变，没有变化事件。

## 示例

```js
console.log(UIPasteboard.generalPasteboard.name);
```

**结果**：输出 `com.apple.UIKit.pboard.general`。

## 对应的 iOS API

`UIPasteboard.name`。

## 参见

- [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md)：按名字取回来
