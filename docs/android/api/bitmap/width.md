---
type: reference
native: "android.graphics.Bitmap#getWidth"
---

# `Bitmap`：`width` 属性

**`width`** 只读属性是图的宽，单位是像素。

## 值

正整数，单位是像素。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 图的像素数据有多少列，它就是多少，和屏幕的密度无关。图在屏幕上显示多宽，由显示它的视图和 [`density`](density.md) 决定。
- 图的大小不会变，没有变化通知。
- [`recycle()`](recycle.md) 之后还能读。

## 示例

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png');
console.log(bitmap.width, bitmap.height);
```

**结果**：`assets/images/halves.png` 是 40 × 30 的图时，控制台输出 `40 30`。

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { targetSampleSize: 2 });
console.log(bitmap.width);
```

**结果**：控制台输出 `20`。按 1/2 解码，宽是原图的一半。

## 对应的 Android API

`Bitmap.getWidth()`。

## 参见

- [`height`](height.md)：图的高
- [单位](../units.md#图片的像素)
