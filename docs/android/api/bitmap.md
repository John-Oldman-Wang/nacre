---
type: reference
native: android.graphics.Bitmap
status: partial
---

# `Bitmap`

**`Bitmap`** 表示放在内存里的一张图：一块宽 × 高个像素的数据。它的宽高、像素格式、占多少内存都能读；像素能一个一个读写，也能一整块读写；还能缩放、裁出一块、复制，或者编码成 JPEG、PNG、WebP 文件。

`Bitmap` 不能直接写进视图。要显示它，包成 [`BitmapDrawable`](bitmap-drawable.md)，写进 [`ImageView`](image-view.md) 的 [`drawable`](image-view/drawable.md) 或者视图的 [`background`](view/background.md)。

`Bitmap` 不是视图，不分自由和挂上：拿到就能用，任何页面都能显示它，同一张图可以同时显示在很多个视图里。它不派发事件。宽高、坐标的单位是像素，见[单位](units.md#图片的像素)。

**继承关系**：没有父类。

怎么读图、按显示的大小解码，见指南[显示图片](../guides/images.md)。

## 构造函数

不能用 `new` 创建。`new Bitmap()` 抛：

```
TypeError: Illegal constructor: Bitmap is created by AImageDecoder.decodeBitmap(), Bitmap.createScaledBitmap() or Bitmap.createBitmap()
```

`Bitmap` 从下面几处拿到：[`AImageDecoder.decodeBitmap()`](a-image-decoder/decodebitmap.md) 解码图片文件；[`Bitmap.createScaledBitmap()`](bitmap/createscaledbitmap.md) 和 [`Bitmap.createBitmap()`](bitmap/createbitmap.md) 从已有的 `Bitmap` 生成，`Bitmap.createBitmap()` 也能建一张空白的图；已有的 `Bitmap` 的 [`copy()`](bitmap/copy.md) 复制出一张。[`AImageDecoder.decodeDrawable()`](a-image-decoder/decodedrawable.md) 得到的 `BitmapDrawable` 也拿着一个。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| [`Bitmap.createScaledBitmap()`](bitmap/createscaledbitmap.md) | 缩放成一张新的图 |
| [`Bitmap.createBitmap()`](bitmap/createbitmap.md) | 从一张图里裁出一块，成为一张新的图；或者建一张空白的图 |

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

读写像素：

| 方法 | 说明 |
| --- | --- |
| [`getPixel()`](bitmap/getpixel.md) | 读一个像素的颜色 |
| [`getPixels()`](bitmap/getpixels.md) | 读一块区域的全部像素 |
| [`setPixel()`](bitmap/setpixel.md) | 改一个像素的颜色 |
| [`setPixels()`](bitmap/setpixels.md) | 把一块区域的像素换成给的数据 |
| [`eraseColor()`](bitmap/erasecolor.md) | 把整张图改成一个颜色 |

复制、编码、释放：

| 方法 | 说明 |
| --- | --- |
| [`copy()`](bitmap/copy.md) | 复制成一张新的图，可以换格式、可以让新图能改 |
| [`compress()`](bitmap/compress.md) | 编码成 JPEG、PNG 或 WebP 文件 |
| [`recycle()`](bitmap/recycle.md) | 马上释放像素占的内存 |

## 像素数据

[`getPixels()`](bitmap/getpixels.md) 读出来、[`setPixels()`](bitmap/setpixels.md) 写进去的像素是一个字节数组：读出来是 `Uint8ClampedArray`，写的时候也收 `Uint8Array`。

- 每个像素 4 个字节，依次是红、绿、蓝、透明度，都是 0–255。透明度 0 是全透明，255 是不透明。
- 颜色分量没有乘以透明度：半透明的红是 `255, 0, 0, 128`。
- 颜色按 sRGB 表示。
- 像素一行接一行排：从左上角开始，先是第一行从左到右，再是第二行。宽是 `w` 的区域里，第 `x` 列、第 `y` 行的像素从下标 `(y * w + x) * 4` 开始。
- 不管图的 [`config`](bitmap/config.md) 是什么，都是这个格式。

这和 Web 的 `ImageData.data` 是同一种排列，处理 `ImageData` 的代码可以直接用在这个数组上。

## 能改的图

只有 [`isMutable`](bitmap/ismutable.md) 是 `true` 的图能写像素。[`Bitmap.createBitmap({ width, height })`](bitmap/createbitmap.md) 建的空白图能改；解码出来的图默认不能改，要改的话解码时写 `mutableRequired: true`，或者用 [`copy({ isMutable: true })`](bitmap/copy.md) 复制一张能改的。

放在显存里的图（`config` 是 `'hardware'`）像素读不了也写不了，复制成 `'argb8888'` 之后就能读写。

改了正在显示的图，显示它的视图自己会重画，不用另外通知。

## 释放了的图

[`recycle()`](bitmap/recycle.md) 之后，图的像素没有了，[`isRecycled`](bitmap/isrecycled.md) 是 `true`。这时：

- `width`、`height` 等只读属性照常能读。
- 读写像素、缩放、裁切、复制、编码、建 `BitmapDrawable`、写进 `BitmapDrawable` 的 `bitmap`，都抛 `DOMException` 的 `InvalidStateError`（返回 `Promise` 的方法是 `Promise` 被拒绝），报错里写着 `the bitmap has been recycled`。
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

### 把图变成灰的，存成文件

```js
const photo = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const data = await photo.getPixels();
for (let i = 0; i < data.length; i += 4) {
  const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
  data[i] = gray;
  data[i + 1] = gray;
  data[i + 2] = gray;
}
const result = photo.copy({ isMutable: true });
await result.setPixels(data);
console.log(result.getPixel(5, 5), result.getPixel(35, 25));

const fs = application.fileSystem;
await fs.writeBytes(fs.files + '/gray.png', await result.compress({ format: 'png' }));
```

**结果**：控制台输出 `#4c4c4c #1d1d1d`：红的左半边变成深灰，蓝的右半边变成更深的灰。`photo` 不变。App 的 `files` 目录里多了一个 `gray.png`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `bitmap.getWidth()` / `getHeight()` | `bitmap.width` / `bitmap.height` |
| `bitmap.getConfig()` == `Bitmap.Config.ARGB_8888` | `bitmap.config === 'argb8888'` |
| `bitmap.hasAlpha()` | `bitmap.hasAlpha` |
| `bitmap.setDensity(DisplayMetrics.DENSITY_MEDIUM)` | `bitmap.density = 160` |
| `bitmap.setDensity(Bitmap.DENSITY_NONE)` | `bitmap.density = null` |
| `bitmap.getPixel(x, y)`（返回 ARGB 整数） | `bitmap.getPixel(x, y)`（返回 `'#rrggbb'` 字符串） |
| `bitmap.getPixels(pixels, 0, w, x, y, w, h)`（ARGB 整数） | `await bitmap.getPixels({ x, y, width: w, height: h })`（RGBA 字节） |
| `bitmap.setPixels(pixels, 0, w, x, y, w, h)` | `await bitmap.setPixels(data, { x, y, width: w, height: h })` |
| `bitmap.setPixel(x, y, Color.RED)` | `bitmap.setPixel(x, y, '#ff0000')` |
| `bitmap.eraseColor(Color.WHITE)` | `bitmap.eraseColor('#ffffff')` |
| `bitmap.copy(Bitmap.Config.ARGB_8888, true)` | `bitmap.copy({ config: 'argb8888', isMutable: true })` |
| `bitmap.compress(Bitmap.CompressFormat.JPEG, 90, out)` | `await bitmap.compress({ format: 'jpeg', quality: 0.9 })` |
| `Bitmap.createScaledBitmap(src, w, h, true)` | `Bitmap.createScaledBitmap(src, { width: w, height: h })` |
| `Bitmap.createBitmap(src, x, y, w, h)` | `Bitmap.createBitmap(src, { x, y, width: w, height: h })` |
| `Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)` | `Bitmap.createBitmap({ width: w, height: h })` |
| `imageView.setImageBitmap(bitmap)` | `imageView.drawable = new BitmapDrawable(bitmap)` |

## 参见

- [`AImageDecoder`](a-image-decoder.md)：把图片文件解码成 `Bitmap`
- [`BitmapDrawable`](bitmap-drawable.md)：把 `Bitmap` 显示在视图里
- [`Blob`](blob.md)：[`compress()`](bitmap/compress.md) 得到的文件内容
- [`writeBytes()`](file-system/writebytes.md)：把编码好的图存成文件
- [颜色](colors.md)：`getPixel()`、`setPixel()`、`eraseColor()` 用的颜色字符串
- [单位](units.md#图片的像素)：图片的尺寸为什么是像素
- [显示图片](../guides/images.md)
