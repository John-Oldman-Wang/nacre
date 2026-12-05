---
type: reference
native: "android.graphics.Bitmap#getByteCount"
---

# `Bitmap`：`byteCount` 属性

**`byteCount`** 只读属性是图的像素数据占多少字节。

## 值

整数，单位是字节。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 等于宽 × 高 × 每个像素的字节数。每个像素几个字节由 [`config`](config.md) 决定，`'argb8888'` 是 4 字节：40 × 30 的图是 4800 字节。
- 为这张图实际分配的内存可能更多，读 [`allocationByteCount`](allocationbytecount.md)。
- 不会变，没有变化通知。

## 示例

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
console.log(bitmap.byteCount);
```

**结果**：`assets/images/halves.png` 是 40 × 30 的图时，控制台输出 `4800`。

## 对应的 Android API

`Bitmap.getByteCount()`。

## 参见

- [`allocationByteCount`](allocationbytecount.md)：实际分配了多少字节
- [`config`](config.md)：像素的格式
