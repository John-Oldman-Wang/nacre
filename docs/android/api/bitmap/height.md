---
type: reference
native: "android.graphics.Bitmap#getHeight"
---

# `Bitmap`：`height` 属性

**`height`** 只读属性是图的高，单位是像素。

## 值

正整数，单位是像素。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 图的像素数据有多少行，它就是多少，和屏幕的密度无关。图在屏幕上显示多高，由显示它的视图和 [`density`](density.md) 决定。
- 图的大小不会变，没有变化通知。
- [`recycle()`](recycle.md) 之后还能读。

## 示例

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png');
const ratio = bitmap.width / bitmap.height;
console.log(ratio.toFixed(2));
```

**结果**：`assets/images/halves.png` 是 40 × 30 的图时，控制台输出 `1.33`：图的宽高比。

## 对应的 Android API

`Bitmap.getHeight()`。

## 参见

- [`width`](width.md)：图的宽
- [单位](../units.md#图片的像素)
