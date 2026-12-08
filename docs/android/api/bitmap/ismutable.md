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
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) 带 `mutableRequired: true` 解出来的图是 `true`，不带时是 `false`。
- [`Bitmap.createBitmap({ width, height })`](createbitmap.md) 建的空白图是 `true`。
- [`copy()`](copy.md) 得到的图由它的 `isMutable` 选项决定，不写是 `false`。
- 放在显存里的图（[`config`](config.md) 是 `'hardware'`）是 `false`。
- 不会变，没有变化通知。

`true` 的图才能写像素。`false` 的图上，[`setPixel()`](setpixel.md)、[`eraseColor()`](erasecolor.md) 抛 `DOMException` 的 `NoModificationAllowedError`，[`setPixels()`](setpixels.md) 的 `Promise` 以它被拒绝；显存里的图抛的是 `InvalidStateError`。要改一张不能改的图，先 `copy({ isMutable: true })`，改复制出来的那张。

不能改的图交给 [`Bitmap.createScaledBitmap()`](createscaledbitmap.md)、缩放成它自己的大小时，得到的就是这张图本身，不是新的一张。

## 示例

```js
const editable = await AImageDecoder.decodeBitmap('images/halves.png', { mutableRequired: true });
const gpu = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'hardware' });
console.log(editable.isMutable, gpu.isMutable);
```

**结果**：控制台输出 `true false`。

```js
const decoded = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const blank = Bitmap.createBitmap({ width: 4, height: 3 });
console.log(decoded.isMutable, blank.isMutable, decoded.copy({ isMutable: true }).isMutable);
```

**结果**：控制台输出 `false true true`。

## 对应的 Android API

`Bitmap.isMutable()`。

## 参见

- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md)：`mutableRequired`
- [`copy()`](copy.md)：复制一张能改的图
- [`setPixel()`](setpixel.md)、[`setPixels()`](setpixels.md)、[`eraseColor()`](erasecolor.md)：只能用在能改的图上
- [`Bitmap.createScaledBitmap()`](createscaledbitmap.md)
