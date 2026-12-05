---
type: reference
native: "java.nio.file.Files#write"
---

# `FileSystem`：`writeBytes()` 方法

**`writeBytes()`** 方法把一个 [`Blob`](../../../api/blob.md) 里的字节写进一个文件，替换文件原来的全部内容。

## 语法

```
writeBytes(path, blob)
```

### 参数

**`path`**

文件的绝对路径，以 `/` 开头的非空字符串。见[路径](../file-system.md#路径)。

**`blob`**

要写的内容，一个 `Blob`。手里是 `ArrayBuffer` 或 `Uint8Array` 时，先包一层：`new Blob([buffer])`。`fetch()` 的响应用 `await response.blob()` 拿到 `Blob`。

### 返回值

`Promise<void>`，写完时兑现成 `undefined`。

- 文件不存在时新建，存在时整个替换。
- 上一级目录必须已经存在：不存在时被拒绝，`name` 是 `'NotFoundError'`。先用 [`makeDirectory()`](makedirectory.md) 建好。
- 写进 [`assets`](assets.md) 时被拒绝，`name` 是 `'NoModificationAllowedError'`。
- 和 [`writeText()`](writetext.md) 一样先写临时文件，写到一半出错时原来的文件不变。
- 其他失败的情况见[出错时得到什么](../file-system.md#出错时得到什么)。

### 异常

**`TypeError`**

当场抛出，不返回 `Promise`：

- `path` 不是字符串，或者是空串：`writeBytes: path must be a non-empty string`。
- `path` 不以 `/` 开头：`writeBytes: path must be absolute (start with '/'), got '<路径>'`。
- `blob` 不是 `Blob`：`writeBytes: the second argument must be a Blob`。

## 示例

```js
async function saveBytes() {
  const fs = application.fileSystem;
  const path = fs.files + '/data.bin';
  await fs.writeBytes(path, new Blob([new Uint8Array([0, 1, 2, 255])]));
  const read = await fs.readBytes(path);
  console.log(Array.from(new Uint8Array(read)).join(','));
}
saveBytes();
```

**结果**：控制台输出 `0,1,2,255`。

## 对应的 Android API

`Files.write(path, bytes)`。Java 收 `byte[]`，这里收 `Blob`。Java 在调用的线程上同步写，这里在后台写，返回 `Promise`。

## 参见

- [`readBytes()`](readbytes.md)：读字节
- [`Blob`](../../../api/blob.md)
- [把下载的图片存进缓存目录](../../guides/files.md#把下载的图片存进缓存目录)
