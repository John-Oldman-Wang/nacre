---
type: reference
native: UIPasteboard.persistent
---

# `UIPasteboard`：`isPersistent` 属性

**`isPersistent`** 属性表示 App 退出之后，剪贴板里的内容还在不在。

## 值

布尔。

- 只读。给它赋值抛 `TypeError`。
- `true`：内容在 App 退出之后还在。系统剪贴板，和 App 用 [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md)、[`UIPasteboard.pasteboardWithUniqueName()`](pasteboardwithuniquename.md) 建的剪贴板，读到的都是 `true`。
- `false`：App 退出时内容被清掉。
- 它由系统决定，不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
console.log(UIPasteboard.generalPasteboard.isPersistent, scratch.isPersistent);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `true true`。

## 对应的 iOS API

`UIPasteboard.persistent`，ObjC 里读它的方法是 `isPersistent`。设置它的 `setPersistent:` 从 iOS 10 起不起作用，这里没有。

## 参见

- [`UIPasteboard.removePasteboardWithName()`](removepasteboardwithname.md)：不用了就删掉
