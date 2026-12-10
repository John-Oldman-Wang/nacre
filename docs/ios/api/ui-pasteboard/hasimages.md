---
type: reference
native: UIPasteboard.hasImages
---

# `UIPasteboard`：`hasImages` 属性

**`hasImages`** 属性表示剪贴板里有没有图片。它只查询，不取内容，不会弹出系统提示。

## 值

布尔。

- 只读。给它赋值抛 `TypeError`。
- `true`：至少有一条内容是图片。用 [`items`](items.md) 在 `'automatic'` 键或者 `'public.png'` 这类图片类型下放的 `UIImage` 也算。
- `false`：没有。
- 这个 App 自己改了内容时派发 [`change`](change-event.md) 事件。别的 App 改了内容时没有事件，回到前台后重新读。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
console.log(scratch.hasImages);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `false`：新建的剪贴板是空的。

## 对应的 iOS API

`UIPasteboard.hasImages`。

## 参见

- [`image`](image.md)
