---
type: reference
native: "java.nio.file.Files#readAllBytes"
---

# `FileSystem`: `readText()` method

The **`readText()`** method reads the text of a whole file as UTF-8.

## Syntax

```
readText(path)
```

### Parameters

**`path`**

The absolute path of the file, a non-empty string that starts with `/`. See [Paths](../file-system.md#paths). It can be a file in [`assets`](assets.md).

### Return value

`Promise<string>`, fulfilled with all the text of the file.

- The whole file is read into memory in one go, with no reading in segments. In the acceptance run, 1 MB of text read back complete.
- A BOM (`U+FEFF`) at the start of the file is removed; bytes that are not valid UTF-8 are replaced with `U+FFFD` (`�`), without an error.
- When the file does not exist it is rejected with `name` being `'NotFoundError'`. For other failures, see [What you get on errors](../file-system.md#what-you-get-on-errors).

### Exceptions

**`TypeError`**

Thrown on the spot, without returning a `Promise`:

- `path` is not a string, or is an empty string: `readText: path must be a non-empty string`.
- `path` does not start with `/`: `readText: path must be absolute (start with '/'), got 'notes/a.txt'`.

## Examples

```js
async function demo() {
  const fs = application.fileSystem;
  await fs.writeText(fs.files + '/hello.txt', 'Hello Nacre');
  console.log(await fs.readText(fs.files + '/hello.txt'));
}
demo();
```

**Result**: the console prints `Hello Nacre`.

## Corresponding Android API

`Files.readAllBytes(path)`, then decoded as UTF-8. For a file in `assets`, `AssetManager.open()`. Java reads synchronously on the calling thread; here the read runs in the background and returns a `Promise`; an `IOException` becomes a rejection of the `Promise`.

## See also

- [`readBytes()`](readbytes.md): read binary content
- [`writeText()`](writetext.md): write text
