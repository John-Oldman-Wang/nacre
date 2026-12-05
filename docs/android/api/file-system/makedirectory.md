---
type: reference
native: "java.nio.file.Files#createDirectories"
---

# `FileSystem`：`makeDirectory()` 方法

**`makeDirectory()`** 方法建一个目录，路径上中间缺的各层目录一起建。

## 语法

```
makeDirectory(path)
```

### 参数

**`path`**

要建的目录的绝对路径，以 `/` 开头的非空字符串。见[路径](../file-system.md#路径)。

### 返回值

`Promise<void>`，建好时兑现成 `undefined`。

- 中间各层一起建：`makeDirectory(fs.files + '/a/b')` 在 `a` 不存在时把 `a` 和 `a/b` 都建出来。
- 目录已经在了，照常兑现，不报错。所以写文件之前可以放心先调一次。
- 这个位置上已经有一个文件时被拒绝，`name` 是 `'InvalidModificationError'`。
- 在 [`assets`](assets.md) 里建时被拒绝，`name` 是 `'NoModificationAllowedError'`。
- 其他失败的情况见[出错时得到什么](../file-system.md#出错时得到什么)。

### 异常

**`TypeError`**

当场抛出，不返回 `Promise`：

- `path` 不是字符串，或者是空串：`makeDirectory: path must be a non-empty string`。
- `path` 不以 `/` 开头：`makeDirectory: path must be absolute (start with '/'), got '<路径>'`。

## 示例

```js
async function prepare() {
  const fs = application.fileSystem;
  const dir = fs.files + '/notes/2026';
  await fs.makeDirectory(dir);
  await fs.makeDirectory(dir);
  await fs.writeText(dir + '/12-05.txt', '今天');
  console.log(await fs.exists(fs.files + '/notes'));
}
prepare();
```

**结果**：控制台输出 `true`。`notes` 和 `notes/2026` 都建好了；第二次调用没有报错。

## 对应的 Android API

`Files.createDirectories(path)`。Java 同步执行，这里在后台建，返回 `Promise`。

## 参见

- [`readDirectory()`](readdirectory.md)：列目录
- [`remove()`](remove.md)：删除目录
