---
type: reference
native: android.graphics.Bitmap
status: partial
---

# `Bitmap`

**`Bitmap`** 表示一张解码好的图：一块宽 × 高个像素的数据，放在内存里。它的宽高、像素格式、占多少内存都能读，还能读单个像素的颜色、缩放、裁出一块。

`Bitmap` 不能直接写进视图。要显示它，包成 [`BitmapDrawable`](bitmap-drawable.md)，写进 [`ImageView`](image-view.md) 的 [`drawable`](image-view/drawable.md) 或者视图的 [`background`](view/background.md)。

`Bitmap` 不是视图，不分自由和挂上：拿到就能用，任何页面都能显示它，同一张图可以同时显示在很多个视图里。它不派发事件。宽高、坐标的单位是像素，见[单位](units.md#图片的像素)。

**继承关系**：没有父类。

怎么读图、按显示的大小解码，见指南[显示图片](../guides/images.md)。

## 构造函数

不能用 `new` 创建。`new Bitmap()` 抛：

```
TypeError: Illegal constructor: Bitmap is created by AImageDecoder.decodeBitmap(), Bitmap.createScaledBitmap() or Bitmap.createBitmap()
```

`Bitmap` 从下面三处拿到：[`AImageDecoder.decodeBitmap()`](a-image-decoder/decodebitmap.md) 解码图片文件，[`Bitmap.createScaledBitmap()`](bitmap/createscaledbitmap.md) 和 [`Bitmap.createBitmap()`](bitmap/createbitmap.md) 从已有的 `Bitmap` 生成。[`AImageDecoder.decodeDrawable()`](a-image-decoder/decodedrawable.md) 得到的 `BitmapDrawable` 也拿着一个。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| [`Bitmap.createScaledBitmap()`](bitmap/createscaledbitmap.md) | 缩放成一张新的图 |
| [`Bitmap.createBitmap()`](bitmap/createbitmap.md) | 从一张图里裁出一块，成为一张新的图 |

## 实例属性

关于这张图的事实，都只读：

| 属性 | 说明 |
| --- | --- |
| [`width`](bitmap/width.md) <small>只读</small> | 宽，像素 |
| [`height`](bitmap/height.md) <small>只读</small> | 高，像素 |
| [`config`](bitmap/config.md) <small>只读</small> | 像素的格式 |
| [`byteCount`](bitmap/bytecount.md) <small>只读</small> | 像素数据占多少字节 |
| [`allocationByteCount`](bitmap/allocationbytecount.md) <small>只读</small> | 为像素数据分配了多少字节 |
| [`isMutable`](bitmap/ismutable.md) <small>只读</small> | 像素能不能改 |
| [`isPremultiplied`](bitmap/ispremultiplied.md) <small>只读</small> | 颜色分量是否预先乘了透明度 |
| [`hasAlpha`](bitmap/hasalpha.md) <small>只读</small> | 有没有透明度 |
| [`isRecycled`](bitmap/isrecycled.md) <small>只读</small> | 是否已经释放了像素的内存 |

显示时用的：

| 属性 | 说明 |
| --- | --- |
| [`density`](bitmap/density.md) | 每英寸多少像素：决定图上一个像素在屏幕上占多大 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`getPixel()`](bitmap/getpixel.md) | 读一个像素的颜色 |
| [`recycle()`](bitmap/recycle.md) | 马上释放像素占的内存 |

## 释放了的图

[`recycle()`](bitmap/recycle.md) 之后，图的像素没有了，[`isRecycled`](bitmap/isrecycled.md) 是 `true`。这时：

- `width`、`height` 等只读属性照常能读。
- 读像素、缩放、裁切、建 `BitmapDrawable`、写进 `BitmapDrawable` 的 `bitmap`，都抛 `DOMException` 的 `InvalidStateError`，报错里写着 `the bitmap has been recycled`。
- 已经写进某个视图、当时视图没在页面上的，视图之后放进页面时这张图什么都不画，不报错。

不调 `recycle()` 也可以：没有任何引用的 `Bitmap` 会被自动回收。

## 示例

### 读图的大小和一个像素

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
console.log(bitmap.width, bitmap.height, bitmap.config);
console.log(bitmap.getPixel(5, 5));
```

**结果**：`assets/images/halves.png` 是 40 × 30、左半边红、右半边蓝的 PNG 时，控制台先输出 `40 30 argb8888`，再输出 `#ff0000`。

### 做一张缩略图

```js
const photo = await AImageDecoder.decodeBitmap('images/halves.png');
const thumb = Bitmap.createScaledBitmap(photo, { width: 20, height: 15 });
const view = new ImageView();
view.drawable = new BitmapDrawable(thumb);
console.log(thumb.width, thumb.height);
```

**结果**：控制台输出 `20 15`。`view` 放进页面后显示这张缩略图。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `bitmap.getWidth()` / `getHeight()` | `bitmap.width` / `bitmap.height` |
| `bitmap.getConfig()` == `Bitmap.Config.ARGB_8888` | `bitmap.config === 'argb8888'` |
| `bitmap.hasAlpha()` | `bitmap.hasAlpha` |
| `bitmap.setDensity(DisplayMetrics.DENSITY_MEDIUM)` | `bitmap.density = 160` |
| `bitmap.setDensity(Bitmap.DENSITY_NONE)` | `bitmap.density = null` |
| `bitmap.getPixel(x, y)`（返回 ARGB 整数） | `bitmap.getPixel(x, y)`（返回 `'#rrggbb'` 字符串） |
| `Bitmap.createScaledBitmap(src, w, h, true)` | `Bitmap.createScaledBitmap(src, { width: w, height: h })` |
| `Bitmap.createBitmap(src, x, y, w, h)` | `Bitmap.createBitmap(src, { x, y, width: w, height: h })` |
| `imageView.setImageBitmap(bitmap)` | `imageView.drawable = new BitmapDrawable(bitmap)` |

## 参见

- [`AImageDecoder`](a-image-decoder.md)：把图片文件解码成 `Bitmap`
- [`BitmapDrawable`](bitmap-drawable.md)：把 `Bitmap` 显示在视图里
- [单位](units.md#图片的像素)：图片的尺寸为什么是像素
- [显示图片](../guides/images.md)
