---
type: reference
native: "java.nio.file.Files#readAllBytes"
---

# `FileSystem`：`readBytes()` 方法

**`readBytes()`** 方法读出整个文件的字节。

## 语法

```
readBytes(path)
```

### 参数

**`path`**

文件的绝对路径，以 `/` 开头的非空字符串。见[路径](../file-system.md#路径)。可以是 [`assets`](assets.md) 里的文件。

### 返回值

`Promise<ArrayBuffer>`，兑现成文件的全部字节。

- 整个文件一次读进内存，没有分段读。
- 要按字节看，用 `new Uint8Array(buffer)`。
- 文件不存在时被拒绝，`name` 是 `'NotFoundError'`。其他失败的情况见[出错时得到什么](../file-system.md#出错时得到什么)。

### 异常

**`TypeError`**

当场抛出，不返回 `Promise`：

- `path` 不是字符串，或者是空串：`readBytes: path must be a non-empty string`。
- `path` 不以 `/` 开头：`readBytes: path must be absolute (start with '/'), got '<路径>'`。

## 示例

项目里有一张图 `assets/images/logo.png`。

```js
async function readSignature() {
  const fs = application.fileSystem;
  const buffer = await fs.readBytes(fs.assets + '/images/logo.png');
  console.log(Array.from(new Uint8Array(buffer.slice(0, 4))).join(','));
}
readSignature();
```

**结果**：控制台输出 `137,80,78,71`，是 PNG 文件开头的四个字节。

## 对应的 Android API

`Files.readAllBytes(path)`；读 `assets` 里的文件时是 `AssetManager.open()` 再读完。Java 得到 `byte[]`，这里是 `ArrayBuffer`。Java 在调用的线程上同步读，这里在后台读，返回 `Promise`。

## 参见

- [`readText()`](readtext.md)：按文本读
- [`writeBytes()`](writebytes.md)：写字节
