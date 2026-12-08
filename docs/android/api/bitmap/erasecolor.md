---
type: reference
native: "android.graphics.Bitmap#eraseColor"
---

# `Bitmap`：`eraseColor()` 方法

**`eraseColor()`** 方法把整张图的每个像素都改成同一个颜色。

## 语法

```
eraseColor(color)
```

### 参数

**`color`**

颜色字符串，比如 `'#ffffff'`、`'rgba(0, 0, 0, 0.5)'`，写法见[颜色](../colors.md)。`'transparent'` 把图清成全透明。颜色按写的值存进去，不乘以透明度。

### 返回值

无（`undefined`）。方法是同步的：返回时整张图已经改好。

### 异常

报错的开头都是 `Failed to execute 'eraseColor' on 'Bitmap': `，下面只写后半句。

**`TypeError`**

- 没传参数：`1 argument required, but only 0 present.`
- 颜色写错：`"reddish" is not a valid color`。

**`DOMException`（`NoModificationAllowedError`）**

图不能改（[`isMutable`](ismutable.md) 是 `false`）：`the bitmap is immutable; copy({ isMutable: true }) it first`。

**`DOMException`（`InvalidStateError`）**

- 图已经 [`recycle()`](recycle.md) 了：`the bitmap has been recycled`。
- 图放在显存里（[`config`](config.md) 是 `'hardware'`）：`the pixels of a bitmap with config 'hardware' cannot be changed`。

## 说明

- 常用在刚建好的空白图上，先铺一层底色，再用 [`setPixel()`](setpixel.md)、[`setPixels()`](setpixels.md) 往上改。
- 要改一张不能改的图（比如解码出来的），先用 [`copy()`](copy.md) 复制一张能改的：`copy({ isMutable: true })`。
- 图正在页面上的视图里显示时（`ImageView` 的图、视图的背景或前景，包括套在别的 Drawable 里的），改完之后显示它的视图自己会重画，下一帧屏幕上就是新的像素，不用另外通知视图。

## 示例

```js
const bitmap = Bitmap.createBitmap({ width: 4, height: 3 });
bitmap.eraseColor('#ff0000');
console.log(bitmap.getPixel(0, 0), bitmap.getPixel(3, 2));
bitmap.eraseColor('transparent');
console.log(bitmap.getPixel(0, 0));
```

**结果**：控制台先输出 `#ff0000 #ff0000`：左上角和右下角都是红的。再输出 `#00000000`：清成了全透明。

## 对应的 Android API

`Bitmap.eraseColor(int c)`。Java 的颜色是 ARGB 整数，这里是颜色字符串。Java 对不能改的图抛 `IllegalStateException`，这里是 `NoModificationAllowedError`。Java 改了像素不通知显示这张图的视图，要自己调 `invalidate()`；这里不用。

## 参见

- [颜色](../colors.md)：颜色字符串的写法
- [`setPixel()`](setpixel.md)：改一个像素
- [`Bitmap.createBitmap()`](createbitmap.md)：建一张空白的图
