---
type: reference
native: UIImagePNGRepresentation
---

# `UIImage`: `pngData()` method

The **`pngData()`** method encodes the image into PNG bytes and returns a [`Blob`](../fetch.md).

## Syntax

```
pngData()
```

### Parameters

None.

### Return value

A `Blob` with MIME type `'image/png'`. Returns `null` without throwing if the image can't be encoded (for example, an empty image or unsupported format).

### Exceptions

None.

## Examples

```js
const dot = UIImage.imageNamed('JS/assets/dot');
const blob = dot ? dot.pngData() : null;
if (blob) {
  const restored = UIImage.imageWithData(blob);
  console.log(blob.type, blob.size > 0, restored !== null);
}
```

**Result**: the console outputs `image/png true true`.

## Corresponding iOS API

`UIImagePNGRepresentation(image)`.

## See also

- [`jpegData()`](jpegdata.md)
- [`UIImage.imageWithData()`](imagewithdata.md)
