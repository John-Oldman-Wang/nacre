---
type: reference
native: "android.graphics.Bitmap#createBitmap"
---

# `Bitmap.createBitmap()` 静态方法

**`Bitmap.createBitmap()`** 静态方法得到一张新的 [`Bitmap`](../bitmap.md)：从一张图里裁出一块矩形，或者建一张指定大小的空白图。

## 语法

```
Bitmap.createBitmap(src, { x, y, width, height })
Bitmap.createBitmap({ width, height })
Bitmap.createBitmap({ width, height, config })
```

第一个参数是 `Bitmap` 时裁出一块，是别的对象时建空白的图。

### 参数

裁出一块时：

**`src`**

要裁的 `Bitmap`。

**`options.x`**、**`options.y`**

裁出的这一块左上角在 `src` 上的位置，0 或更大的整数，单位是像素。小数去掉小数部分。必须写。

**`options.width`**、**`options.height`**

裁出的这一块的宽和高，大于 0 的整数，单位是像素。必须写。`x + width` 不能超过 `src` 的宽，`y + height` 不能超过 `src` 的高。

建空白的图时：

**`options.width`**、**`options.height`**

新图的宽和高，大于 0 的整数，单位是像素。小数去掉小数部分。必须写。

**`options.config`** <small>可选</small>

新图的像素格式，[`config`](config.md) 的取值之一。不写是 `'argb8888'`。`'rgba1010102'` 要 Android 13 起才能写。不能是 `'hardware'`：显存里的图写不了像素，空白的图建出来没法往上画。要一张显存里的图，先用别的格式建好、画好，再 [`copy({ config: 'hardware' })`](copy.md)。

### 返回值

裁出一块时：一个 `Bitmap`，宽高是 `width` × `height`，内容是 `src` 上那一块的像素。原来的图不变。

建空白的图时：一个新的 `Bitmap`，宽高是 `width` × `height`，每个像素都是全透明的（[`getPixel()`](getpixel.md) 读到 `'#00000000'`），能改（[`isMutable`](ismutable.md) 是 `true`）。用 [`setPixel()`](setpixel.md)、[`setPixels()`](setpixels.md)、[`eraseColor()`](erasecolor.md) 往上画。

方法是同步的：直接返回，不是 `Promise`。

### 异常

报错的开头都是 `Failed to execute 'createBitmap' on 'Bitmap': `，下面只写后半句。

**`TypeError`**

- 一个参数都没传：`1 argument required, but only 0 present.`
- 裁的时候只传了 `src`：`2 arguments required, but only 1 present.`
- 第一个参数既不是 `Bitmap` 也不是对象，比如 `5`：`expected an object, got 5`。
- 裁的时候第二个参数不是对象，比如照 Java 按位置传 `createBitmap(src, 20, 0, 20, 30)`：`parameter 2 is not of type 'object'.`
- 少了某个成员：`required member x is undefined.` 建空白的图时少了宽或高也是这一条，比如 `required member height is undefined.`
- 某个成员不是有限的数：`x: expected a finite number, got "a"`。
- `config` 写了不认识的名字：`config has no value "argb"; expected one of: alpha8 / rgb565 / argb4444 / argb8888 / rgbaF16 / hardware / rgba1010102`。Android 12 及更早的系统上，列出的名字里没有 `rgba1010102`。
- 空白的图写了 `config: 'hardware'`：`a blank bitmap cannot have config 'hardware' (it would have no pixels to write); create it with another config and copy({ config: 'hardware' }) it`。

**`RangeError`**

- `x` 或 `y` 是负数：`y: expected an integer not less than 0, got -1`。
- `width` 或 `height` 不大于 0：`width: expected an integer greater than 0, got 0`。
- 裁的这一块超出了 `src`：`the area (30, 0, 20 × 30) is outside the bitmap (40 × 30)`。
- 内存放不下：`message` 以 `out of memory` 开头，没有上面那个开头。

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

```js
const blank = Bitmap.createBitmap({ width: 4, height: 3 });
console.log(blank.width, blank.height, blank.config, blank.isMutable, blank.getPixel(0, 0));
```

**结果**：控制台输出 `4 3 argb8888 true #00000000`：一张 4 × 3、全透明、能改的图。

## 对应的 Android API

- `Bitmap.createBitmap(Bitmap source, int x, int y, int width, int height)`：位置和大小写成 options 对象。Java 对超出范围的区域抛 `IllegalArgumentException`，这里抛 `RangeError`。
- `Bitmap.createBitmap(int width, int height, Bitmap.Config config)`：宽高和格式写成 options 对象。Java 的 `config` 必须传，这里不写是 `'argb8888'`。Java 对 `Bitmap.Config.HARDWARE` 抛 `IllegalArgumentException`，这里抛 `TypeError`。

## 参见

- [`Bitmap.createScaledBitmap()`](createscaledbitmap.md)：缩放
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md)：解码时用 `crop` 只解一块
- [`eraseColor()`](erasecolor.md)、[`setPixels()`](setpixels.md)：往空白的图上画
- [`copy()`](copy.md)：复制成别的格式
