---
type: reference
native: "java.nio.file.Files#write"
---

# `FileSystem`：`writeText()` 方法

**`writeText()`** 方法按 UTF-8 把文本写进一个文件，替换文件原来的全部内容。

## 语法

```
writeText(path, text)
```

### 参数

**`path`**

文件的绝对路径，以 `/` 开头的非空字符串。见[路径](../file-system.md#路径)。

**`text`**

要写的文本，字符串。不做转换：不是字符串时抛 `TypeError`。

### 返回值

`Promise<void>`，写完时兑现成 `undefined`。

- 文件不存在时新建，存在时整个替换。要在末尾加内容，先读出来、拼上、再整个写回去。
- 上一级目录必须已经存在，不会自动建：不存在时被拒绝，`name` 是 `'NotFoundError'`。先用 [`makeDirectory()`](makedirectory.md) 建好。
- 写进 [`assets`](assets.md) 时被拒绝，`name` 是 `'NoModificationAllowedError'`。
- 先写进同一个目录里的一个临时文件，写完再换成目标文件，所以写到一半出错时原来的文件不变。
- 其他失败的情况见[出错时得到什么](../file-system.md#出错时得到什么)。

### 异常

**`TypeError`**

当场抛出，不返回 `Promise`：

- `path` 不是字符串，或者是空串：`writeText: path must be a non-empty string`。
- `path` 不以 `/` 开头：`writeText: path must be absolute (start with '/'), got '<路径>'`。
- `text` 不是字符串：`writeText: the second argument must be a string`。

## 示例

```js
async function saveDraft() {
  const fs = application.fileSystem;
  const path = fs.files + '/draft.txt';
  await fs.writeText(path, '第一版');
  await fs.writeText(path, '换掉');
  console.log(await fs.readText(path));
}
saveDraft();
```

**结果**：控制台输出 `换掉`。第二次写入替换了整个文件。

## 对应的 Android API

`Files.write(path, text.getBytes(StandardCharsets.UTF_8))`。这里先写临时文件、再用 `Files.move(…, ATOMIC_MOVE)` 换过去。Java 在调用的线程上同步写，这里在后台写，返回 `Promise`。

## 参见

- [`readText()`](readtext.md)：读文本
- [`writeBytes()`](writebytes.md)：写字节
- [保存和读取一份 JSON 数据](../../guides/files.md#保存和读取一份-json-数据)
