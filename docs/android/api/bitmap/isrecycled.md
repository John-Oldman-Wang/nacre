---
type: reference
native: "android.graphics.Bitmap#isRecycled"
---

# `Bitmap`：`isRecycled` 属性

**`isRecycled`** 只读属性表示这张图的像素内存是否已经用 [`recycle()`](recycle.md) 释放了。

## 值

布尔值。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 新拿到的图是 `false`。[`recycle()`](recycle.md) 成功之后是 `true`，之后一直是 `true`。
- 是 `true` 时，读像素、缩放、裁切、建 [`BitmapDrawable`](../bitmap-drawable.md) 都抛 `DOMException` 的 `InvalidStateError`。`width`、`height` 照常能读。
- 只在 JS 调 `recycle()` 时变，所以没有变化通知。

## 示例

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png');
console.log(bitmap.isRecycled);
bitmap.recycle();
console.log(bitmap.isRecycled, bitmap.width);
```

**结果**：控制台先输出 `false`，再输出 `true 40`。

## 对应的 Android API

`Bitmap.isRecycled()`。

## 参见

- [`recycle()`](recycle.md)：释放像素的内存
