---
type: reference
native: UIImagePNGRepresentation
---

# `UIImage`：`pngData()` 方法

**`pngData()`** 方法把图片编码成 PNG 格式的字节，返回 [`Blob`](../fetch.md)。

## 语法

```
pngData()
```

### 参数

无。

### 返回值

MIME 类型为 `'image/png'` 的 `Blob`。无法编码时（例如空白图片或系统不支持的格式）返回 `null`，不抛异常。

### 异常

无。

## 示例

```js
const dot = UIImage.imageNamed('JS/assets/dot');
const blob = dot ? dot.pngData() : null;
if (blob) {
  const restored = UIImage.imageWithData(blob);
  console.log(blob.type, blob.size > 0, restored !== null);
}
```

**结果**：控制台输出 `image/png true true`。

## 对应的 iOS API

`UIImagePNGRepresentation(image)`。

## 参见

- [`jpegData()`](jpegdata.md)
- [`UIImage.imageWithData()`](imagewithdata.md)
