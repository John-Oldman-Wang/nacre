---
type: reference
native: UIPasteboard.image
---

# `UIPasteboard`：`image` 属性

**`image`** 属性是剪贴板里的第一张图片。读它取出内容，写它替换内容。

## 值

[`UIImage`](../ui-image.md) 或 `null`。

- 可读，可写。
- 读：第一张图片。剪贴板里没有图片时是 `null`。读出来的是从剪贴板里的数据新建的图片，不是写进去的那个对象，`===` 比较是 `false`；像素尺寸和写进去的一样。
- 写一张图片：替换剪贴板里原有的全部内容，放成一条。系统把它存成 PNG、JPEG 等几种表示，粘贴的一方挑自己认得的。
- 写 `null` 或 `undefined`：清空剪贴板。
- 写进去之后，剪贴板存的是图片的一份拷贝，之后再改那个 `UIImage` 不影响剪贴板。

> **注意**：内容来自别的 App 时，读 `image` 会弹出系统提示，用户回应之前这一行不返回。见[读取时的系统提示](../ui-pasteboard.md#读取时的系统提示)。只想知道有没有图片，读 [`hasImages`](hasimages.md)。

### 写错时

写的不是 `UIImage`（也不是 `null`）抛 `TypeError`，剪贴板不变：`image must be a UIImage or null, got "photo.png"`。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
const icon = UIImage.systemImageNamed('star.fill');
if (icon !== null) {
  scratch.image = icon;
  console.log(scratch.hasImages, scratch.image instanceof UIImage);
}
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `true true`。

## 对应的 iOS API

`UIPasteboard.image`。

## 参见

- [`images`](images.md)：全部的图片
- [复制图片](../../guides/clipboard.md#复制图片)
