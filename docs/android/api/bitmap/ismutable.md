---
type: reference
native: "android.graphics.Bitmap#isMutable"
---

# `Bitmap`：`isMutable` 属性

**`isMutable`** 只读属性表示这张图的像素能不能改。

## 值

布尔值。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) 带 `mutableRequired: true` 解出来的图是 `true`。
- 放在显存里的图（[`config`](config.md) 是 `'hardware'`）是 `false`。
- 不会变，没有变化通知。

不能改的图交给 [`Bitmap.createScaledBitmap()`](createscaledbitmap.md)、缩放成它自己的大小时，得到的就是这张图本身，不是新的一张。

## 示例

```js
const editable = await AImageDecoder.decodeBitmap('images/halves.png', { mutableRequired: true });
const gpu = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'hardware' });
console.log(editable.isMutable, gpu.isMutable);
```

**结果**：控制台输出 `true false`。

## 对应的 Android API

`Bitmap.isMutable()`。

## 参见

- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md)：`mutableRequired`
- [`Bitmap.createScaledBitmap()`](createscaledbitmap.md)
