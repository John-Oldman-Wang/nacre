---
type: reference
native: "android.graphics.Bitmap#hasAlpha"
---

# `Bitmap`: `hasAlpha` property

The **`hasAlpha`** read-only property is whether this image carries alpha: whether some pixels may be not fully opaque.

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- A fully opaque PNG decodes to `false`; a PNG with translucent pixels is `true`.
- It doesn't change, and there is no change notification.

## Examples

```js
const opaque = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const translucent = await AImageDecoder.decodeBitmap('images/alpha.png', { allocator: 'software' });
console.log(opaque.hasAlpha, translucent.hasAlpha);
```

**Result**: When `assets/images/halves.png` is opaque and `assets/images/alpha.png` is translucent, the console prints `false true`.

## Corresponding Android API

`Bitmap.hasAlpha()`. Java has a method; here it is a read-only property.

## See also

- [`isPremultiplied`](ispremultiplied.md): whether the color components are premultiplied by the alpha
- [`config`](config.md): `'rgb565'` has no alpha
