---
type: reference
native: "+[UIPasteboard pasteboardWithUniqueName]"
---

# `UIPasteboard.pasteboardWithUniqueName()` 静态方法

**`UIPasteboard.pasteboardWithUniqueName()`** 静态方法建一个 App 自己的剪贴板，名字由系统起，不会和已有的重复。

## 语法

```
UIPasteboard.pasteboardWithUniqueName()
```

### 参数

无。

### 返回值

`UIPasteboard`，一个新建的、空的剪贴板。它的名字从 [`name`](name.md) 读。每次调用得到一个不同名字的新剪贴板。

### 异常

无。

## 说明

- 新建的剪贴板是空的：[`numberOfItems`](numberofitems.md) 是 0。
- 它和 [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md) 建出来的一样：不碰系统剪贴板，读它不弹出系统提示，App 退出之后还在。用完用 [`UIPasteboard.removePasteboardWithName()`](removepasteboardwithname.md) 删掉，否则它一直留着。
- 要在下次启动时找回它，把 [`name`](name.md) 存下来，再用 [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md) 取。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
console.log(scratch.name.length > 0, scratch.numberOfItems);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `true 0`。最后一行把它删掉。

## 对应的 iOS API

`+[UIPasteboard pasteboardWithUniqueName]`。

## 参见

- [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md)
- [`UIPasteboard.removePasteboardWithName()`](removepasteboardwithname.md)
