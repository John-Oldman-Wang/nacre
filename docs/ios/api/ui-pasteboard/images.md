---
type: reference
native: UIPasteboard.images
---

# `UIPasteboard`：`images` 属性

**`images`** 属性是剪贴板里全部的图片，一条一张。读它取出内容，写它替换内容。

## 值

[`UIImage`](../ui-image.md) 的数组，或者 `null`。

- 可读，可写。
- 读：每条有图片的条目给一张。读出来的是从剪贴板里的数据新建的图片，不是写进去的那些对象。剪贴板里没有图片时是 `null`。
- 写一个数组：替换剪贴板里原有的全部内容，一张放成一条。
- 写 `null`、`undefined` 或空数组 `[]`：清空剪贴板。

> **注意**：内容来自别的 App 时，读 `images` 会弹出系统提示，用户回应之前这一行不返回。见[读取时的系统提示](../ui-pasteboard.md#读取时的系统提示)。

### 写错时

- 有一个元素不是 `UIImage`，抛 `TypeError`，整次写入不生效：`images[1] must be a UIImage, got "x"`。
- 写的不是数组（也不是 `null`）抛 `TypeError`：`images must be an array of UIImage or null, got …`。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
const star = UIImage.systemImageNamed('star.fill');
const heart = UIImage.systemImageNamed('heart.fill');
if (star !== null && heart !== null) {
  scratch.images = [star, heart];
  const back = scratch.images;
  console.log(scratch.numberOfItems, back === null ? 0 : back.length);
}
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `2 2`。

## 对应的 iOS API

`UIPasteboard.images`。

## 参见

- [`image`](image.md)：只读写第一张
