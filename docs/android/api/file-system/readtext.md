---
type: reference
native: "java.nio.file.Files#readAllBytes"
---

# `FileSystem`：`readText()` 方法

**`readText()`** 方法按 UTF-8 读出整个文件的文本。

## 语法

```
readText(path)
```

### 参数

**`path`**

文件的绝对路径，以 `/` 开头的非空字符串。见[路径](../file-system.md#路径)。可以是 [`assets`](assets.md) 里的文件。

### 返回值

`Promise<string>`，兑现成文件的全部文本。

- 整个文件一次读进内存，没有分段读。验收里读回 1 MB 的文本，内容完整。
- 文件开头的 BOM（`U+FEFF`）去掉；不是合法 UTF-8 的字节换成 `U+FFFD`（`�`），不报错。
- 文件不存在时被拒绝，`name` 是 `'NotFoundError'`。其他失败的情况见[出错时得到什么](../file-system.md#出错时得到什么)。

### 异常

**`TypeError`**

当场抛出，不返回 `Promise`：

- `path` 不是字符串，或者是空串：`readText: path must be a non-empty string`。
- `path` 不以 `/` 开头：`readText: path must be absolute (start with '/'), got 'notes/a.txt'`。

## 示例

```js
async function demo() {
  const fs = application.fileSystem;
  await fs.writeText(fs.files + '/hello.txt', '你好 Nacre');
  console.log(await fs.readText(fs.files + '/hello.txt'));
}
demo();
```

**结果**：控制台输出 `你好 Nacre`。

## 对应的 Android API

`Files.readAllBytes(path)`，再按 UTF-8 解码。读 `assets` 里的文件时是 `AssetManager.open()`。Java 在调用的线程上同步读，这里在后台读，返回 `Promise`；`IOException` 换成 `Promise` 被拒绝。

## 参见

- [`readBytes()`](readbytes.md)：读二进制内容
- [`writeText()`](writetext.md)：写文本
