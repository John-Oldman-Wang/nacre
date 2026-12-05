---
type: reference
native: "android.graphics.Bitmap#isPremultiplied"
---

# `Bitmap`: `isPremultiplied` property

The **`isPremultiplied`** read-only property is whether the pixels' red, green and blue components are premultiplied by the alpha.

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- An opaque image is `false`.
- An image with alpha decodes to `true` by default; decoded by [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) with `unpremultipliedRequired: true` it is `false`.
- It doesn't change, and there is no change notification.

## Examples

```js
const premul = await AImageDecoder.decodeBitmap('images/alpha.png', { allocator: 'software' });
const straight = await AImageDecoder.decodeBitmap('images/alpha.png', {
  allocator: 'software',
  unpremultipliedRequired: true,
});
console.log(premul.isPremultiplied, straight.isPremultiplied);
```

**Result**: When `assets/images/alpha.png` is a translucent image, the console prints `true false`.

## Corresponding Android API

`Bitmap.isPremultiplied()`.

## See also

- [`hasAlpha`](hasalpha.md): whether it has alpha
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md): `unpremultipliedRequired`
