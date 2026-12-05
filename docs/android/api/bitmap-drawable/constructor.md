---
type: reference
native: "android.graphics.drawable.BitmapDrawable#BitmapDrawable(Resources, Bitmap)"
---

# `BitmapDrawable()` 构造函数

**`BitmapDrawable()`** 构造函数用一个 [`Bitmap`](../bitmap.md) 创建一个 [`BitmapDrawable`](../bitmap-drawable.md)。

## 语法

```
new BitmapDrawable(bitmap)
```

### 参数

**`bitmap`**

要画的 `Bitmap`，或者 `null`。`null` 时什么都不画，之后可以写 [`bitmap`](bitmap.md) 属性换上一张图。必须传：要先建、之后再给图，写 `new BitmapDrawable(null)`。`undefined` 等于 `null`。

### 返回值

一个新的 `BitmapDrawable`：[`bitmap`](bitmap.md) 是传进来的图，[`tileModeX`](tilemodex.md)、[`tileModeY`](tilemodey.md) 是 `null`，[`isFilterBitmap`](isfilterbitmap.md) 是 `true`，[`alpha`](../drawable/alpha.md) 是 `1`。

### 异常

**`TypeError`**

- 一个参数都没传：`Failed to construct 'BitmapDrawable': 1 argument required, but only 0 present.`
- `bitmap` 不是 `Bitmap` 也不是 `null`：`Failed to construct 'BitmapDrawable': expected a Bitmap, got Object`。

**`DOMException`（`InvalidStateError`）**

`bitmap` 已经 [`recycle()`](../bitmap/recycle.md) 了：`Failed to construct 'BitmapDrawable': the bitmap has been recycled`。

## 说明

建出来的 `BitmapDrawable` 可以马上写进视图，视图自由时也可以。JS 的类可以继承 `BitmapDrawable`：`class Tiled extends BitmapDrawable {}` 能 `new`。

## 示例

```js
const bitmap = await AImageDecoder.decodeBitmap('images/logo.png');
const d = new BitmapDrawable(bitmap);
console.log(d.bitmap === bitmap, d.isFilterBitmap);
```

**结果**：控制台输出 `true true`。

```js
const later = new BitmapDrawable(null);
const photo = new ImageView();
photo.drawable = later;
later.bitmap = await AImageDecoder.decodeBitmap('images/logo.png');
```

**效果**：`photo` 先什么都不显示；解码完成后显示 `logo.png`。

## 对应的 Android API

`new BitmapDrawable(Resources res, Bitmap bitmap)`。JS 里不传 `Resources`：图按显示它的页面的密度缩放。

## 参见

- [`bitmap`](bitmap.md)：换一张图
- [`AImageDecoder.decodeDrawable()`](../a-image-decoder/decodedrawable.md)：解码时直接得到 `BitmapDrawable`
