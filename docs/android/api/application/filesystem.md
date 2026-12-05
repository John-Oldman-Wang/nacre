---
type: reference
---

# `Application`：`fileSystem` 属性

**`fileSystem`** 只读属性是 App 自己的文件存储：几个目录的路径，和读写文件的方法。

## 值

[`FileSystem`](../file-system.md)。

- 可读：是。不依赖页面，`main.js` 的顶层就能读。
- 可写：否。给它赋值抛 `TypeError`。
- 每次读到的都是同一个对象。
- 读写的方法都返回 `Promise`，在后台进行。

## 示例

```js
async function demo() {
  const fs = application.fileSystem;
  await fs.writeText(fs.files + '/hello.txt', '你好');
  console.log(await fs.readText(fs.files + '/hello.txt'));
}
demo();
```

**结果**：控制台输出 `你好`。

## 对应的 Android API

没有一个对应的 Java 对象。目录来自 `Context.getFilesDir()`、`getNoBackupFilesDir()`、`getCacheDir()`，读写对应 `java.nio.file.Files` 的方法，项目的 `assets/` 对应 `Context.getAssets()`。见 [`FileSystem`](../file-system.md#对应的-android-api)。

## 参见

- [`FileSystem`](../file-system.md)：目录和方法
- [`storage`](storage.md)：存设置和少量状态的入口
- [读写文件](../../guides/files.md)
