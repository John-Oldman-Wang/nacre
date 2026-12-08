---
type: reference
native: "android.graphics.Bitmap#getPixels"
---

# `Bitmap`：`getPixels()` 方法

**`getPixels()`** 方法读出图上一块矩形区域的全部像素，得到一个字节数组。不传区域时读整张图。

## 语法

```
getPixels()
getPixels(rect)
```

### 参数

**`rect`** <small>可选</small>

要读的区域，`{ x, y, width, height }`，单位是像素，四个成员都要写。`x`、`y` 是区域左上角的位置，`width`、`height` 是区域的宽和高，都是整数：小数去掉小数部分，字符串里的数照常转换。区域必须整个在图里面：`x`、`y` 不小于 0，`x + width` 不超过 [`width`](width.md)，`y + height` 不超过 [`height`](height.md)。

不传、传 `null` 或 `undefined` 时读整张图。

### 返回值

一个 `Promise`，兑现成一个新的 `Uint8ClampedArray`，长度是区域的宽 × 高 × 4。

数组的格式见[像素数据](../bitmap.md#像素数据)：每个像素依次是红、绿、蓝、透明度四个字节，颜色分量没有乘以透明度，一行接一行。不管图的 [`config`](config.md) 是什么，都是这个格式：`'rgb565'` 的图读出来也是每个像素四个字节，透明度是 255。

每次调用得到一个新的数组。改这个数组不影响图。

### 异常

不当场抛。下面的情况 `Promise` 被拒绝，报错的开头都是 `Failed to execute 'getPixels' on 'Bitmap': `，下面只写后半句。

**`TypeError`**

- `rect` 不是对象：`rect: expected an object { x, y, width, height }, got "all"`。
- `rect` 少了成员：`rect: required member height is undefined.`
- `rect` 的成员不是有限的数：`rect.x: expected a finite number, got "a"`。

**`RangeError`**

- `rect` 的宽或高不大于 0：`rect.width: expected an integer greater than 0, got 0`。
- 区域超出了图，包括 `x`、`y` 是负数：`the area (39, 0, 2 × 1) is outside the bitmap (40 × 30)`。
- 内存放不下：`message` 以 `out of memory` 开头，没有上面那个开头。

**`DOMException`（`InvalidStateError`）**

- 图已经 [`recycle()`](recycle.md) 了：`the bitmap has been recycled`。
- 图放在显存里（`config` 是 `'hardware'`）：`the pixels of a bitmap with config 'hardware' are not readable`。

## 说明

- 像素在后台读出，等待时界面照常响应。
- 返回的 `Promise` 落定之前，这张图的 [`recycle()`](recycle.md) 抛 `InvalidStateError`。
- 显存里的图先用 [`copy()`](copy.md) 复制成 `'argb8888'`，再读复制出来的那张。
- 读出来的数组改完之后，可以原样交给 [`setPixels()`](setpixels.md) 写进一张能改的图。
- 只要一两个像素的颜色时，用 [`getPixel()`](getpixel.md)：它直接返回颜色字符串，不用等 `Promise`。

## 示例

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const data = await bitmap.getPixels();
console.log(data.length);
console.log(data[0], data[1], data[2], data[3]);
console.log(data[39 * 4], data[39 * 4 + 1], data[39 * 4 + 2], data[39 * 4 + 3]);
```

**结果**：`assets/images/halves.png` 是左半边红、右半边蓝的 40 × 30 的图时，控制台依次输出 `4800`、`255 0 0 255`、`0 0 255 255`。第一行最左边的像素是红的，最右边（第 39 列）是蓝的。

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const part = await bitmap.getPixels({ x: 19, y: 2, width: 2, height: 1 });
console.log(Array.from(part).join(','));
```

**结果**：控制台输出 `255,0,0,255,0,0,255,255`。第 19 列是左半边的最后一列，红的；第 20 列是蓝的。

## 对应的 Android API

`Bitmap.getPixels(int[] pixels, int offset, int stride, int x, int y, int width, int height)`。写法差在这几处：

- Java 把颜色写进调用者给的 `int[]`，每个像素一个 ARGB 整数；这里返回一个新的 `Uint8ClampedArray`，每个像素四个字节，顺序是红、绿、蓝、透明度。
- 没有 `offset` 和 `stride`：数组里一行紧接着一行。
- 区域写成 `rect` 对象，不传是整张图。
- Java 在调用的线程上同步读，这里在后台读，返回 `Promise`。
- Java 对显存里的图、释放了的图抛 `IllegalStateException`，区域越界抛 `IllegalArgumentException`；这里分别是 `InvalidStateError` 和 `RangeError`。

## 参见

- [像素数据](../bitmap.md#像素数据)：数组的格式
- [`setPixels()`](setpixels.md)：把同样格式的数组写进图里
- [`getPixel()`](getpixel.md)：读一个像素的颜色字符串
