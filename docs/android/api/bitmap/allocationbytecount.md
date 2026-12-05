---
type: reference
native: "android.graphics.Bitmap#getAllocationByteCount"
---

# `Bitmap`：`allocationByteCount` 属性

**`allocationByteCount`** 只读属性是为这张图的像素数据分配了多少字节。

## 值

整数，单位是字节。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 不比 [`byteCount`](bytecount.md) 小。像素数据实际用的是 `byteCount`，分配的内存可能更多。
- 不会变，没有变化通知。

## 示例

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
console.log(bitmap.allocationByteCount >= bitmap.byteCount);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`Bitmap.getAllocationByteCount()`。

## 参见

- [`byteCount`](bytecount.md)：像素数据占多少字节
