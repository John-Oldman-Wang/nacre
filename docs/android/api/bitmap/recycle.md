---
type: reference
native: "android.graphics.Bitmap#recycle"
---

# `Bitmap`：`recycle()` 方法

**`recycle()`** 方法马上释放这张图的像素占的内存。释放之后这张图不能再显示，也不能再读像素。

## 语法

```
recycle()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

**`DOMException`（`InvalidStateError`）**

- 还有在页面上的视图显示着这张图：`Failed to execute 'recycle' on 'Bitmap': the bitmap is displayed by a view that is attached to an activity`。
- [`getPixels()`](getpixels.md)、[`setPixels()`](setpixels.md) 或 [`compress()`](compress.md) 还没做完，它返回的 `Promise` 还没落定：`Failed to execute 'recycle' on 'Bitmap': getPixels(), setPixels() or compress() has not finished with the bitmap`。等 `Promise` 落定之后再调。

这两种情况下图都没有被释放。

「显示着」指的是：拿着这张图的 [`BitmapDrawable`](../bitmap-drawable.md) 写在一个在页面上的视图上，当 [`ImageView`](../image-view.md) 的 [`drawable`](../image-view/drawable.md)、当视图的 [`background`](../view/background.md)，或者放在 [`RippleDrawable`](../ripple-drawable.md) 的内容里，都算。

## 说明

- 释放之后 [`isRecycled`](isrecycled.md) 是 `true`。[`width`](width.md)、[`height`](height.md) 等只读属性照常能读。
- 释放之后读写像素、缩放、裁切、复制、编码、建 `BitmapDrawable`、写进 `BitmapDrawable` 的 [`bitmap`](../bitmap-drawable/bitmap.md)，都抛 `InvalidStateError`；返回 `Promise` 的方法是 `Promise` 以 `InvalidStateError` 被拒绝。
- 再调一次 `recycle()` 什么都不做，不抛。
- 视图从页面上拿下来之后，它显示过的图就能释放。只写在自由的视图上的图，随时能释放；这个视图之后放进页面时，这张图什么都不画，不报错。
- 不调 `recycle()` 也可以：没有任何引用的 `Bitmap` 会被自动回收。`recycle()` 用在想马上收回一张大图的内存时。

## 示例

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png');
bitmap.recycle();
console.log(bitmap.isRecycled);
bitmap.recycle();
```

**结果**：控制台输出 `true`。第二次 `recycle()` 不抛。

```js
application.addEventListener('activitycreate', async (e) => {
  const bitmap = await AImageDecoder.decodeBitmap('images/halves.png');
  const view = new ImageView();
  view.drawable = new BitmapDrawable(bitmap);
  e.activity.contentView = view;

  try {
    bitmap.recycle();
  } catch (err) {
    console.log(err.name);
  }

  e.activity.contentView = null;
  bitmap.recycle();
  console.log(bitmap.isRecycled);
});
```

**结果**：控制台先输出 `InvalidStateError`：视图在页面上，不能释放。把视图拿下来之后释放成功，再输出 `true`。

```js
const bitmap = Bitmap.createBitmap({ width: 64, height: 64 });
const encoding = bitmap.compress({ format: 'png' });
try {
  bitmap.recycle();
} catch (err) {
  console.log(err.name);
}
await encoding;
bitmap.recycle();
console.log(bitmap.isRecycled);
```

**结果**：控制台先输出 `InvalidStateError`：编码还没做完，不能释放。等编码完了释放成功，再输出 `true`。

## 对应的 Android API

`Bitmap.recycle()`。Java 不检查图是不是正在显示，图被释放之后系统再画它时 App 会崩溃；这里在有页面上的视图显示着这张图时抛 `InvalidStateError`，不释放。`getPixels()`、`setPixels()`、`compress()` 没做完时也一样抛 `InvalidStateError`，不释放。

## 参见

- [`isRecycled`](isrecycled.md)：是否已经释放
- [`Bitmap`](../bitmap.md#释放了的图)：释放之后哪些还能用
