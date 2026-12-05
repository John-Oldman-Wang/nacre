---
type: reference
---

# `Application`: `fileSystem` property

The read-only **`fileSystem`** property is the app's own file storage: the paths of a few directories, and the methods that read and write files.

## Value

[`FileSystem`](../file-system.md).

- Readable: yes. It does not depend on an activity, so you can read it at the top level of `main.js`.
- Writable: no. Assigning to it throws a `TypeError`.
- Every read gives the same object.
- The read and write methods all return a `Promise` and run in the background.

## Examples

```js
async function demo() {
  const fs = application.fileSystem;
  await fs.writeText(fs.files + '/hello.txt', 'Hello');
  console.log(await fs.readText(fs.files + '/hello.txt'));
}
demo();
```

**Result**: the console prints `Hello`.

## Corresponding Android API

There is no single corresponding Java object. The directories come from `Context.getFilesDir()`, `getNoBackupFilesDir()` and `getCacheDir()`, reading and writing correspond to the methods of `java.nio.file.Files`, and the project's `assets/` corresponds to `Context.getAssets()`. See [`FileSystem`](../file-system.md#corresponding-android-api).

## See also

- [`FileSystem`](../file-system.md): the directories and methods
- [`storage`](storage.md): the entry point for settings and small amounts of state
- [Read and write files](../../guides/files.md)
