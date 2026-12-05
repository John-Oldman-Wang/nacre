---
type: reference
native: android.graphics.ImageDecoder.ImageInfo
---

# `AImageDecoder.ImageInfo` 静态属性

**`AImageDecoder.ImageInfo`** 静态属性是 [`AImageDecoder.decodeHeader()`](decodeheader.md) 的结果的类。一个 `ImageInfo` 记着一张图的宽高、类型、是不是动图。

## 值

一个类。

- 可读：是。
- 可写：否。
- 不能用 `new` 创建。`new AImageDecoder.ImageInfo()` 抛 `TypeError: Illegal constructor: AImageDecoder.ImageInfo is created by AImageDecoder.decodeHeader()`。
- 用处是判断一个对象是不是 `decodeHeader()` 的结果：`info instanceof AImageDecoder.ImageInfo`。

### `ImageInfo` 的字段

`ImageInfo` 是读的那一刻的结果，三个字段都只读，给它们赋值抛 `TypeError`：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `size` | `{ width, height }` | 图的宽和高，单位是像素。对象是冻结的 |
| `mimeType` | 字符串 | 图片的类型，比如 `'image/png'`、`'image/gif'` |
| `isAnimated` | 布尔值 | 是不是动图：多帧的 GIF 是 `true`，PNG 这类只有一帧的图是 `false` |

## 示例

```js
const info = await AImageDecoder.decodeHeader('images/spin.gif');
console.log(info instanceof AImageDecoder.ImageInfo);
console.log(info.size.width + '×' + info.size.height, info.mimeType, info.isAnimated);
```

**结果**：`assets/images/spin.gif` 是 8 × 8 的动图时，控制台先输出 `true`，再输出 `8×8 image/gif true`。

## 对应的 Android API

`ImageDecoder.ImageInfo`。Java 的 `getSize()`、`getMimeType()`、`isAnimated()` 在 JS 里是字段 `size`、`mimeType`、`isAnimated`；`size` 是 `{ width, height }`，不是 `Size` 对象。Java 的 `ImageInfo` 只在 `OnHeaderDecodedListener` 的回调里能用，JS 的 `ImageInfo` 一直能读。

## 参见

- [`AImageDecoder.decodeHeader()`](decodeheader.md)：读图的开头，得到 `ImageInfo`
