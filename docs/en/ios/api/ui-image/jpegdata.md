---
type: reference
native: UIImageJPEGRepresentation
---

# `UIImage`: `jpegData()` method

The **`jpegData()`** method encodes the image into JPEG bytes and returns a [`Blob`](../fetch.md).

## Syntax

```
jpegData()
jpegData({ compressionQuality })
```

### Parameters

**`options.compressionQuality`**

Optional. A number for the compression quality, from `0` (smallest file) to `1` (highest quality). Defaults to `1`. Passing `null` or `undefined` uses the default.

### Return value

A `Blob` with MIME type `'image/jpeg'`. Returns `null` without throwing if the image can't be encoded.

### Exceptions

**`TypeError`**

- `options.compressionQuality` is not a number: `compressionQuality must be a number`.

**`RangeError`**

- `options.compressionQuality` is outside `0` to `1`, or is `NaN` / `Infinity`: `compressionQuality must be between 0 and 1`.

## Examples

```js
const dot = UIImage.imageNamed('JS/assets/dot');
const high = dot ? dot.jpegData({ compressionQuality: 0.9 }) : null;
const low = dot ? dot.jpegData({ compressionQuality: 0.1 }) : null;
if (high && low) {
  console.log(high.type, high.size >= low.size);
}
```

**Result**: the console outputs `image/jpeg true`.

## Corresponding iOS API

`UIImageJPEGRepresentation(image, compressionQuality)`.

## See also

- [`pngData()`](pngdata.md)
- [`UIImage.imageWithData()`](imagewithdata.md)
