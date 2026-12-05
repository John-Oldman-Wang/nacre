---
type: reference
native: "android.graphics.Bitmap#createBitmap"
---

# `Bitmap.createBitmap()` 静态方法

**`Bitmap.createBitmap()`** 静态方法从一张图里裁出一块矩形，得到一张新的 [`Bitmap`](../bitmap.md)。原来的图不变。

## 语法

```
Bitmap.createBitmap(src, { x, y, width, height })
```

### 参数

**`src`**

要裁的 `Bitmap`。

**`options.x`**、**`options.y`**

裁出的这一块左上角在 `src` 上的位置，0 或更大的整数，单位是像素。小数去掉小数部分。必须写。

**`options.width`**、**`options.height`**

裁出的这一块的宽和高，大于 0 的整数，单位是像素。必须写。`x + width` 不能超过 `src` 的宽，`y + height` 不能超过 `src` 的高。

### 返回值

一个 `Bitmap`，宽高是 `width` × `height`，内容是 `src` 上那一块的像素。

方法是同步的：直接返回，不是 `Promise`。

### 异常

报错的开头都是 `Failed to execute 'createBitmap' on 'Bitmap': `，下面只写后半句。

**`TypeError`**

- 少传参数，比如只传了 `src`：`2 arguments required, but only 1 present.`
- `src` 不是 `Bitmap`：`expected a Bitmap, got Object`。
- 第二个参数不是对象，比如照 Java 按位置传 `createBitmap(src, 20, 0, 20, 30)`：`parameter 2 is not of type 'object'.`
- 少了某个成员：`required member x is undefined.`
- 某个成员不是有限的数：`x: expected a finite number, got "a"`。

**`RangeError`**

- `x` 或 `y` 是负数：`y: expected an integer not less than 0, got -1`。
- `width` 或 `height` 不大于 0：`width: expected an integer greater than 0, got 0`。
- 这一块超出了 `src`：`the area (30, 0, 20 × 30) is outside the bitmap (40 × 30)`。

**`DOMException`（`InvalidStateError`）**

`src` 已经 [`recycle()`](recycle.md) 了：`the bitmap has been recycled`。

## 说明

只要图的一部分时，也可以在解码时用 [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) 的 `crop`，只解码那一块，不用先解码出整张图。

## 示例

```js
const photo = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const right = Bitmap.createBitmap(photo, { x: 20, y: 0, width: 20, height: 30 });
console.log(right.width, right.height, right.getPixel(1, 1));
```

**结果**：`assets/images/halves.png` 是左红右蓝的 40 × 30 的图时，控制台输出 `20 30 #0000ff`。

## 对应的 Android API

`Bitmap.createBitmap(Bitmap source, int x, int y, int width, int height)`。位置和大小写成 options 对象。Java 对超出范围的区域抛 `IllegalArgumentException`，这里抛 `RangeError`。

## 参见

- [`Bitmap.createScaledBitmap()`](createscaledbitmap.md)：缩放
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md)：解码时用 `crop` 只解一块
