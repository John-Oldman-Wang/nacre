---
type: reference
native: "android.graphics.drawable.BitmapDrawable#setBitmap"
---

# `BitmapDrawable`：`bitmap` 属性

**`bitmap`** 属性是 `BitmapDrawable` 画的那张 [`Bitmap`](../bitmap.md)。

## 值

一个 `Bitmap`，或者 `null`。

- 可读：是。读回的是写进去的那个对象。
- 可写：是。
- 默认值：构造时传的那张图。
- `null`：什么都不画。
- 换一张图之后，每个用着这个 `BitmapDrawable` 的视图都画新的图。视图的宽高是 `'wrapContent'` 时，视图的大小跟着新图变。
- 只在 JS 写它时变，所以没有变化通知。

### 写错时

- 不是 `Bitmap` 也不是 `null`：抛 `TypeError`，比如 `bitmap: expected a Bitmap, got "x"`。
- 已经 [`recycle()`](../bitmap/recycle.md) 了的图：抛 `DOMException` 的 `InvalidStateError`，`bitmap: the bitmap has been recycled`。
- 抛了之后值不变。`undefined` 等于 `null`。

## 示例

```js
const small = await AImageDecoder.decodeBitmap('images/halves.png', { targetSampleSize: 2 });
const full = await AImageDecoder.decodeBitmap('images/halves.png');
const d = new BitmapDrawable(small);
d.bitmap = full;
console.log(d.bitmap === full);
```

**结果**：控制台输出 `true`。

```js
const d = new BitmapDrawable(null);
const view = new ImageView();
view.drawable = d;
AImageDecoder.decodeBitmap('images/logo.png').then((bitmap) => {
  d.bitmap = bitmap;
});
```

**效果**：`view` 先什么都不显示，解码完成后显示 `logo.png`。

## 对应的 Android API

`BitmapDrawable.setBitmap(Bitmap)` 和 `getBitmap()`。Java 的 `setBitmap()` 从 Android 12 起才有；JS 的 `bitmap` 在 Android 11 上也能写。

## 参见

- [`BitmapDrawable()`](constructor.md)：构造时给图
- [`Bitmap`](../bitmap.md)
