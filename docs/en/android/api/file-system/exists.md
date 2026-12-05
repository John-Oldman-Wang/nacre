---
type: reference
native: "java.nio.file.Files#exists"
---

# `FileSystem`: `exists()` method

The **`exists()`** method checks whether there is a file or directory at a path.

## Syntax

```
exists(path)
```

### Parameters

**`path`**

An absolute path, a non-empty string that starts with `/`. See [Paths](../file-system.md#paths). It can be a path in [`assets`](assets.md).

### Return value

`Promise<boolean>`. Fulfilled with `true` when there is a file or directory at the path, and with `false` when there is not.

- It does not distinguish files from directories. To tell which, use the `isDirectory` of [`stat()`](stat.md).
- A path that does not exist is not an error and is not rejected.

### Exceptions

**`TypeError`**

Thrown on the spot, without returning a `Promise`:

- `path` is not a string, or is an empty string: `exists: path must be a non-empty string`.
- `path` does not start with `/`: `exists: path must be absolute (start with '/'), got '<path>'`.

## Examples

```js
async function check() {
  const fs = application.fileSystem;
  console.log(await fs.exists(fs.files + '/missing.txt'));
  console.log(await fs.exists(fs.assets));
}
check();
```

**Result**: the console prints `false`, then `true`.

## Corresponding Android API

`Files.exists(path)`; for a path in `assets`, whether `AssetManager.open()` or `list()` can get anything. Java returns a boolean synchronously; here the check runs in the background and returns a `Promise`.

## See also

- [`stat()`](stat.md): whether it is a directory, and how big
- [Use default content when the file does not exist](../../guides/files.md#use-default-content-when-the-file-does-not-exist)
