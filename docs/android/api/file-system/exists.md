---
type: reference
native: "java.nio.file.Files#exists"
---

# `FileSystem`：`exists()` 方法

**`exists()`** 方法判断一个路径上有没有文件或目录。

## 语法

```
exists(path)
```

### 参数

**`path`**

绝对路径，以 `/` 开头的非空字符串。见[路径](../file-system.md#路径)。可以是 [`assets`](assets.md) 里的路径。

### 返回值

`Promise<boolean>`。路径上有文件或目录时兑现成 `true`，没有时兑现成 `false`。

- 不区分文件和目录。要知道是哪一种，用 [`stat()`](stat.md) 的 `isDirectory`。
- 路径不存在不算出错，不会被拒绝。

### 异常

**`TypeError`**

当场抛出，不返回 `Promise`：

- `path` 不是字符串，或者是空串：`exists: path must be a non-empty string`。
- `path` 不以 `/` 开头：`exists: path must be absolute (start with '/'), got '<路径>'`。

## 示例

```js
async function check() {
  const fs = application.fileSystem;
  console.log(await fs.exists(fs.files + '/没有这个.txt'));
  console.log(await fs.exists(fs.assets));
}
check();
```

**结果**：控制台输出 `false`，然后输出 `true`。

## 对应的 Android API

`Files.exists(path)`；`assets` 里的路径是 `AssetManager.open()` 或 `list()` 能不能拿到东西。Java 同步返回布尔值，这里在后台判断，返回 `Promise`。

## 参见

- [`stat()`](stat.md)：是不是目录、多大
- [文件不存在时用默认内容](../../guides/files.md#文件不存在时用默认内容)
