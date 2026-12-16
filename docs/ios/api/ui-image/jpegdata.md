---
type: reference
native: UIImageJPEGRepresentation
---

# `UIImage`：`jpegData()` 方法

**`jpegData()`** 方法把图片编码成 JPEG 格式的字节，返回 [`Blob`](../fetch.md)。

## 语法

```
jpegData()
jpegData({ compressionQuality })
```

### 参数

**`options.compressionQuality`**

可选。数，压缩质量，从 `0`（最小文件）到 `1`（最高质量），默认 `1`。传 `null` 或 `undefined` 时使用默认。

### 返回值

MIME 类型为 `'image/jpeg'` 的 `Blob`。无法编码时返回 `null`，不抛异常。

### 异常

**`TypeError`**

- `options.compressionQuality` 不是数：`compressionQuality must be a number`。

**`RangeError`**

- `options.compressionQuality` 不在 `0` 到 `1` 之间，或为 `NaN` / `Infinity`：`compressionQuality must be between 0 and 1`。

## 示例

```js
const dot = UIImage.imageNamed('JS/assets/dot');
const high = dot ? dot.jpegData({ compressionQuality: 0.9 }) : null;
const low = dot ? dot.jpegData({ compressionQuality: 0.1 }) : null;
if (high && low) {
  console.log(high.type, high.size >= low.size);
}
```

**结果**：控制台输出 `image/jpeg true`。

## 对应的 iOS API

`UIImageJPEGRepresentation(image, compressionQuality)`。

## 参见

- [`pngData()`](pngdata.md)
- [`UIImage.imageWithData()`](imagewithdata.md)
