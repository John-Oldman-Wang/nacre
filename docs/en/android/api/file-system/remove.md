---
type: reference
native: "java.nio.file.Files#delete"
---

# `FileSystem`: `remove()` method

The **`remove()`** method deletes a file, or deletes a directory together with everything in it.

## Syntax

```
remove(path)
```

### Parameters

**`path`**

The absolute path of the file or directory to delete, a non-empty string that starts with `/`. See [Paths](../file-system.md#paths).

### Return value

`Promise<void>`, fulfilled with `undefined` when the deletion is done.

- A directory is deleted together with its files and subdirectories, and you do not need to empty it first.
- Deletion is permanent; there is no recycle bin.
- When the path does not exist, it is rejected with `name` being `'NotFoundError'`. If you only want "delete if it exists", check with [`exists()`](exists.md) first, or catch `'NotFoundError'`.
- Deleting something in [`assets`](assets.md) is rejected with `name` being `'NoModificationAllowedError'`.
- When the path is a symbolic link, only the link itself is deleted, not what it points to.
- For other failures, see [What you get on errors](../file-system.md#what-you-get-on-errors).

### Exceptions

**`TypeError`**

Thrown on the spot, without returning a `Promise`:

- `path` is not a string, or is an empty string: `remove: path must be a non-empty string`.
- `path` does not start with `/`: `remove: path must be absolute (start with '/'), got '<path>'`.

## Examples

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

**Result**: the console prints `false`. The `downloads` directory and everything in it were deleted.

## Corresponding Android API

`Files.delete(path)`. Java's `delete` cannot delete a directory that is not empty; here the directory is walked, deleting what is inside first and then the directory itself. Java runs synchronously; here the deletion runs in the background and returns a `Promise`.

## See also

- [`makeDirectory()`](makedirectory.md): create a directory
- [Copy, move, delete](../../guides/files.md#copy-move-delete)
