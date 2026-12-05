---
type: reference
native: "android.graphics.ImageDecoder.OnHeaderDecodedListener#onHeaderDecoded"
---

# `AImageDecoder.decodeHeader()` 静态方法

**`AImageDecoder.decodeHeader()`** 静态方法只读一张图的开头，得到它的宽高、类型、是不是动图。它不解码像素。

## 语法

```
AImageDecoder.decodeHeader(input)
```

### 参数

**`input`**

图片从哪里来，下面几种之一：

- 字符串：相对于项目 `assets/` 目录的路径。文件在 `<项目>/assets/images/photo.png` 时写 `'images/photo.png'`。
- [`Blob`](../../../api/blob.md)。
- `ArrayBuffer`、类型化数组（比如 `Uint8Array`）或 `DataView`。类型化数组和 `DataView` 只读它看得到的那一段字节。

### 返回值

一个 `Promise`，兑现成一个 [`AImageDecoder.ImageInfo`](imageinfo.md)：

- `size`：`{ width, height }`，图的宽和高，单位是像素。
- `mimeType`：图片的类型，比如 `'image/png'`。
- `isAnimated`：是不是动图。

### 异常

不当场抛。下面的情况 `Promise` 被拒绝：

**`TypeError`**

- 一个参数都没传：`Failed to execute 'decodeHeader' on 'AImageDecoder': 1 argument required, but only 0 present.`
- `input` 不是上面几种（数、普通对象、`null`、`undefined`、布尔值）：比如 `Failed to execute 'decodeHeader' on 'AImageDecoder': expected a Blob, an ArrayBuffer, a typed array or a path in assets/, got 42`。

**`Error`**

系统读不了这张图时，`Promise` 以一个 `Error` 被拒绝，`name` 是系统给的异常名：

- `'FileNotFoundException'`：`assets/` 里没有这个文件。
- `'DecodeException'`：内容不是认得出来的图片。

## 示例

```js
const info = await AImageDecoder.decodeHeader('images/halves.png');
console.log(info.size.width, info.size.height, info.mimeType, info.isAnimated);
```

**结果**：`assets/images/halves.png` 是 40 × 30 的 PNG 时，控制台输出 `40 30 image/png false`。

```js
const bytes = new Blob(['not an image']);
try {
  await AImageDecoder.decodeHeader(bytes);
} catch (err) {
  console.log(err.name);
}
```

**结果**：控制台输出 `DecodeException`。

## 对应的 Android API

Java 没有单独读头的方法，要在 `ImageDecoder.decodeDrawable(source, listener)` 的 `OnHeaderDecodedListener` 里读 `ImageDecoder.ImageInfo`。JS 的 `decodeHeader()` 读到 `ImageInfo` 就停下，不解码像素。来源直接传，不用先 `ImageDecoder.createSource()`。

## 参见

- [`AImageDecoder.ImageInfo`](imageinfo.md)：结果的三个字段
- [`AImageDecoder.decodeBitmap()`](decodebitmap.md)：知道了大小之后按需要的大小解码
- [显示图片](../../guides/images.md)
