---
type: reference
native: "java.nio.file.Files#readAttributes"
---

# `FileSystem`：`stat()` 方法

**`stat()`** 方法查一个文件或目录的大小、是不是目录、最后修改的时间。

## 语法

```
stat(path)
```

### 参数

**`path`**

绝对路径，以 `/` 开头的非空字符串。见[路径](../file-system.md#路径)。可以是 [`assets`](assets.md) 里的路径。

### 返回值

`Promise<FileStat>`，兑现成一个普通对象：

| 属性 | 类型 | 含义 |
| --- | --- | --- |
| `size` | `number` | 大小，字节。目录的 `size` 是文件系统给目录本身的大小，不是里面文件的总和；`assets` 里的目录是 `0` |
| `isDirectory` | `boolean` | 是目录时是 `true`，是文件时是 `false` |
| `modified` | `number \| null` | 最后修改的时间，毫秒时间戳，`new Date(modified)` 能用。`assets` 里的是 `null`：安装包里的文件没有修改时间 |

- 刚写完的文件，`modified` 和 `Date.now()` 相差在 1 分钟以内（验收里验过）。
- 路径不存在时被拒绝，`name` 是 `'NotFoundError'`。其他失败的情况见[出错时得到什么](../file-system.md#出错时得到什么)。

### 异常

**`TypeError`**

当场抛出，不返回 `Promise`：

- `path` 不是字符串，或者是空串：`stat: path must be a non-empty string`。
- `path` 不以 `/` 开头：`stat: path must be absolute (start with '/'), got '<路径>'`。

## 示例

```js
async function info() {
  const fs = application.fileSystem;
  const path = fs.files + '/hello.txt';
  await fs.writeText(path, '你好 Nacre');
  const stat = await fs.stat(path);
  console.log(stat.size, stat.isDirectory, stat.modified !== null);
}
info();
```

**结果**：控制台输出 `12 false true`。两个汉字各占 3 字节，其余 6 个字符各占 1 字节。

## 对应的 Android API

`Files.readAttributes(path, BasicFileAttributes.class)` 的 `size()`、`isDirectory()`、`lastModifiedTime().toMillis()`。Java 同步返回，这里在后台查，返回 `Promise`。

## 参见

- [`exists()`](exists.md)：只判断有没有
- [`readDirectory()`](readdirectory.md)：列目录
