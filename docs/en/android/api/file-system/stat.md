---
type: reference
native: "java.nio.file.Files#readAttributes"
---

# `FileSystem`: `stat()` method

The **`stat()`** method looks up the size of a file or directory, whether it is a directory, and the last modified time.

## Syntax

```
stat(path)
```

### Parameters

**`path`**

An absolute path, a non-empty string that starts with `/`. See [Paths](../file-system.md#paths). It can be a path in [`assets`](assets.md).

### Return value

`Promise<FileStat>`, fulfilled with a plain object:

| Property | Type | Meaning |
| --- | --- | --- |
| `size` | `number` | The size in bytes. The `size` of a directory is the size the file system gives the directory itself, not the total of the files inside it; for a directory in `assets` it is `0` |
| `isDirectory` | `boolean` | `true` for a directory, `false` for a file |
| `modified` | `number \| null` | The last modified time, a timestamp in milliseconds, usable with `new Date(modified)`. For things in `assets` it is `null`: a file in the install package has no modified time |

- For a file just written, `modified` differs from `Date.now()` by less than 1 minute (verified in the acceptance run).
- When the path does not exist, it is rejected with `name` being `'NotFoundError'`. For other failures, see [What you get on errors](../file-system.md#what-you-get-on-errors).

### Exceptions

**`TypeError`**

Thrown on the spot, without returning a `Promise`:

- `path` is not a string, or is an empty string: `stat: path must be a non-empty string`.
- `path` does not start with `/`: `stat: path must be absolute (start with '/'), got '<path>'`.

## Examples

```js
async function info() {
  const fs = application.fileSystem;
  const path = fs.files + '/hello.txt';
  await fs.writeText(path, 'Hello Nacre');
  const stat = await fs.stat(path);
  console.log(stat.size, stat.isDirectory, stat.modified !== null);
}
info();
```

**Result**: the console prints `11 false true`. All 11 characters take 1 byte each.

## Corresponding Android API

`size()`, `isDirectory()` and `lastModifiedTime().toMillis()` of `Files.readAttributes(path, BasicFileAttributes.class)`. Java returns synchronously; here the lookup runs in the background and returns a `Promise`.

## See also

- [`exists()`](exists.md): only checks whether it exists
- [`readDirectory()`](readdirectory.md): list a directory
