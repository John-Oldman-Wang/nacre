---
type: reference
native: "android.graphics.Bitmap#isPremultiplied"
---

# `Bitmap`：`isPremultiplied` 属性

**`isPremultiplied`** 只读属性表示像素的红、绿、蓝分量是否预先乘了透明度。

## 值

布尔值。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 不透明的图是 `false`。
- 带透明度的图，默认解出来是 `true`；[`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) 带 `unpremultipliedRequired: true` 解出来是 `false`。
- 不会变，没有变化通知。

## 示例

```js
const premul = await AImageDecoder.decodeBitmap('images/alpha.png', { allocator: 'software' });
const straight = await AImageDecoder.decodeBitmap('images/alpha.png', {
  allocator: 'software',
  unpremultipliedRequired: true,
});
console.log(premul.isPremultiplied, straight.isPremultiplied);
```

**结果**：`assets/images/alpha.png` 是一张半透明的图时，控制台输出 `true false`。

## 对应的 Android API

`Bitmap.isPremultiplied()`。

## 参见

- [`hasAlpha`](hasalpha.md)：有没有透明度
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md)：`unpremultipliedRequired`
