---
type: reference
native: "java.nio.file.Files#createDirectories"
---

# `FileSystem`: `makeDirectory()` method

The **`makeDirectory()`** method creates a directory, creating any missing intermediate directories on the path too.

## Syntax

```
makeDirectory(path)
```

### Parameters

**`path`**

The absolute path of the directory to create, a non-empty string that starts with `/`. See [Paths](../file-system.md#paths).

### Return value

`Promise<void>`, fulfilled with `undefined` when the directory is created.

- The intermediate levels are created together: `makeDirectory(fs.files + '/a/b')` creates both `a` and `a/b` when `a` does not exist.
- If the directory already exists, it fulfills as usual, without an error. So it is safe to call once before writing a file.
- When there is already a file at that place, it is rejected with `name` being `'InvalidModificationError'`.
- Creating inside [`assets`](assets.md) is rejected with `name` being `'NoModificationAllowedError'`.
- For other failures, see [What you get on errors](../file-system.md#what-you-get-on-errors).

### Exceptions

**`TypeError`**

Thrown on the spot, without returning a `Promise`:

- `path` is not a string, or is an empty string: `makeDirectory: path must be a non-empty string`.
- `path` does not start with `/`: `makeDirectory: path must be absolute (start with '/'), got '<path>'`.

## Examples

```js
async function prepare() {
  const fs = application.fileSystem;
  const dir = fs.files + '/notes/2026';
  await fs.makeDirectory(dir);
  await fs.makeDirectory(dir);
  await fs.writeText(dir + '/12-05.txt', 'Today');
  console.log(await fs.exists(fs.files + '/notes'));
}
prepare();
```

**Result**: the console prints `true`. Both `notes` and `notes/2026` were created; the second call raised no error.

## Corresponding Android API

`Files.createDirectories(path)`. Java runs synchronously; here the directory is created in the background and a `Promise` is returned.

## See also

- [`readDirectory()`](readdirectory.md): list a directory
- [`remove()`](remove.md): delete a directory
