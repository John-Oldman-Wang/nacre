---
type: reference
native: "java.nio.file.Files#write"
---

# `FileSystem`: `writeBytes()` method

The **`writeBytes()`** method writes the bytes in a [`Blob`](../../../api/blob.md) into a file, replacing all of the file's previous content.

## Syntax

```
writeBytes(path, blob)
```

### Parameters

**`path`**

The absolute path of the file, a non-empty string that starts with `/`. See [Paths](../file-system.md#paths).

**`blob`**

The content to write, a `Blob`. If what you have is an `ArrayBuffer` or `Uint8Array`, wrap it first: `new Blob([buffer])`. For the response of `fetch()`, get a `Blob` with `await response.blob()`.

### Return value

`Promise<void>`, fulfilled with `undefined` when the write is done.

- If the file does not exist it is created; if it exists it is replaced as a whole.
- The parent directory must already exist: if it does not, the call is rejected with `name` being `'NotFoundError'`. Create it first with [`makeDirectory()`](makedirectory.md).
- Writing into [`assets`](assets.md) is rejected with `name` being `'NoModificationAllowedError'`.
- Like [`writeText()`](writetext.md), it writes to a temporary file first, so if an error happens halfway through the write, the original file is unchanged.
- For other failures, see [What you get on errors](../file-system.md#what-you-get-on-errors).

### Exceptions

**`TypeError`**

Thrown on the spot, without returning a `Promise`:

- `path` is not a string, or is an empty string: `writeBytes: path must be a non-empty string`.
- `path` does not start with `/`: `writeBytes: path must be absolute (start with '/'), got '<path>'`.
- `blob` is not a `Blob`: `writeBytes: the second argument must be a Blob`.

## Examples

```js
async function saveBytes() {
  const fs = application.fileSystem;
  const path = fs.files + '/data.bin';
  await fs.writeBytes(path, new Blob([new Uint8Array([0, 1, 2, 255])]));
  const read = await fs.readBytes(path);
  console.log(Array.from(new Uint8Array(read)).join(','));
}
saveBytes();
```

**Result**: the console prints `0,1,2,255`.

## Corresponding Android API

`Files.write(path, bytes)`. Java takes a `byte[]`; here it takes a `Blob`. Java writes synchronously on the calling thread; here the write runs in the background and returns a `Promise`.

## See also

- [`readBytes()`](readbytes.md): read bytes
- [`Blob`](../../../api/blob.md)
- [Save downloaded images into the cache directory](../../guides/files.md#save-downloaded-images-into-the-cache-directory)
