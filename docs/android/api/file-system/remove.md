---
type: reference
native: "java.nio.file.Files#delete"
---

# `FileSystem`：`remove()` 方法

**`remove()`** 方法删除一个文件，或者删除一个目录连同里面的全部内容。

## 语法

```
remove(path)
```

### 参数

**`path`**

要删的文件或目录的绝对路径，以 `/` 开头的非空字符串。见[路径](../file-system.md#路径)。

### 返回值

`Promise<void>`，删完时兑现成 `undefined`。

- 目录连同里面的文件和子目录一起删，不用先清空。
- 删除是永久的，没有回收站。
- 路径不存在时被拒绝，`name` 是 `'NotFoundError'`。只想「有就删」的话，先用 [`exists()`](exists.md) 判断，或者接住 `'NotFoundError'`。
- 删 [`assets`](assets.md) 里的东西时被拒绝，`name` 是 `'NoModificationAllowedError'`。
- 路径是一个符号链接时，只删链接本身，不删它指向的东西。
- 其他失败的情况见[出错时得到什么](../file-system.md#出错时得到什么)。

### 异常

**`TypeError`**

当场抛出，不返回 `Promise`：

- `path` 不是字符串，或者是空串：`remove: path must be a non-empty string`。
- `path` 不以 `/` 开头：`remove: path must be absolute (start with '/'), got '<路径>'`。

## 示例

```js
async function clearDownloads() {
  const fs = application.fileSystem;
  const dir = fs.cache + '/downloads';
  if (await fs.exists(dir)) {
    await fs.remove(dir);
  }
  console.log(await fs.exists(dir));
}
clearDownloads();
```

**结果**：控制台输出 `false`。`downloads` 目录和里面的东西都删掉了。

## 对应的 Android API

`Files.delete(path)`。Java 的 `delete` 删不了不是空的目录，这里遍历目录、先删里面的再删目录本身。Java 同步执行，这里在后台删，返回 `Promise`。

## 参见

- [`makeDirectory()`](makedirectory.md)：建目录
- [复制、移动、删除](../../guides/files.md#复制移动删除)
