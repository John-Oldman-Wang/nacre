---
type: reference
native: "android.graphics.Bitmap#getPixel"
---

# `Bitmap`：`getPixel()` 方法

**`getPixel()`** 方法读图上一个像素的颜色。

## 语法

```
getPixel(x, y)
```

### 参数

**`x`**

整数，像素所在的列，单位是像素。0 是最左边一列，最大是 [`width`](width.md) − 1。小数去掉小数部分，字符串里的数照常转换。

**`y`**

整数，像素所在的行，单位是像素。0 是最上面一行，最大是 [`height`](height.md) − 1。

### 返回值

颜色字符串：不透明的像素是 `'#rrggbb'`，带透明度的是 `'#rrggbbaa'`，字母小写。写法见[颜色](../colors.md)。

### 异常

**`TypeError`**

- 少传参数：`Failed to execute 'getPixel' on 'Bitmap': 2 arguments required, but only 1 present.`
- 坐标不是有限的数：`Failed to execute 'getPixel' on 'Bitmap': expected a finite number, got "a"`。

**`RangeError`**

坐标在图外面，包括负数：`Failed to execute 'getPixel' on 'Bitmap': (40, 0) is outside the bitmap (40 × 30)`。

**`DOMException`（`InvalidStateError`）**

- 图已经 [`recycle()`](recycle.md) 了：`Failed to execute 'getPixel' on 'Bitmap': the bitmap has been recycled`。
- 图放在显存里（[`config`](config.md) 是 `'hardware'`）：`Failed to execute 'getPixel' on 'Bitmap': the pixels of a bitmap with config 'hardware' are not readable`。

## 说明

[`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) 不写 `allocator` 时，图放在哪种内存里由系统决定，可能放在显存里。要读像素，解码时写 `allocator: 'software'`。

## 示例

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
console.log(bitmap.getPixel(5, 5), bitmap.getPixel(35, 25));
```

**结果**：`assets/images/halves.png` 是左半边红、右半边蓝的 40 × 30 的图时，控制台输出 `#ff0000 #0000ff`。

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
try {
  bitmap.getPixel(bitmap.width, 0);
} catch (err) {
  console.log(err.name);
}
```

**结果**：控制台输出 `RangeError`。最右边一列是 `width - 1`。

## 对应的 Android API

`Bitmap.getPixel(int x, int y)`。Java 返回 ARGB 的整数，这里返回颜色字符串。Java 对显存里的图、释放了的图抛 `IllegalStateException`，坐标越界抛 `IllegalArgumentException`；这里分别是 `InvalidStateError` 和 `RangeError`。

## 参见

- [颜色](../colors.md)：颜色字符串的写法
- [`config`](config.md)：像素的格式
