---
type: reference
native: "android.graphics.Bitmap#hasAlpha"
---

# `Bitmap`：`hasAlpha` 属性

**`hasAlpha`** 只读属性表示这张图带不带透明度：像素里可能有不完全不透明的。

## 值

布尔值。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 完全不透明的 PNG 解出来是 `false`；带半透明像素的 PNG 是 `true`。
- 不会变，没有变化通知。

## 示例

```js
const opaque = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const translucent = await AImageDecoder.decodeBitmap('images/alpha.png', { allocator: 'software' });
console.log(opaque.hasAlpha, translucent.hasAlpha);
```

**结果**：`assets/images/halves.png` 不透明、`assets/images/alpha.png` 半透明时，控制台输出 `false true`。

## 对应的 Android API

`Bitmap.hasAlpha()`。Java 是方法，这里是只读属性。

## 参见

- [`isPremultiplied`](ispremultiplied.md)：颜色分量是否预先乘了透明度
- [`config`](config.md)：`'rgb565'` 没有透明度
