---
type: reference
native: "java.nio.file.Files#readAllBytes"
---

# `FileSystem`: `readBytes()` method

The **`readBytes()`** method reads the bytes of a whole file.

## Syntax

```
readBytes(path)
```

### Parameters

**`path`**

The absolute path of the file, a non-empty string that starts with `/`. See [Paths](../file-system.md#paths). It can be a file in [`assets`](assets.md).

### Return value

`Promise<ArrayBuffer>`, fulfilled with all the bytes of the file.

- The whole file is read into memory in one go, with no reading in segments.
- To look at the bytes, use `new Uint8Array(buffer)`.
- When the file does not exist it is rejected with `name` being `'NotFoundError'`. For other failures, see [What you get on errors](../file-system.md#what-you-get-on-errors).

### Exceptions

**`TypeError`**

Thrown on the spot, without returning a `Promise`:

- `path` is not a string, or is an empty string: `readBytes: path must be a non-empty string`.
- `path` does not start with `/`: `readBytes: path must be absolute (start with '/'), got '<path>'`.

## Examples

The project has an image `assets/images/logo.png`.

```js
async function readSignature() {
  const fs = application.fileSystem;
  const buffer = await fs.readBytes(fs.assets + '/images/logo.png');
  console.log(Array.from(new Uint8Array(buffer.slice(0, 4))).join(','));
}
readSignature();
```

**Result**: the console prints `137,80,78,71`, the first four bytes of a PNG file.

## Corresponding Android API

`Files.readAllBytes(path)`; for a file in `assets`, `AssetManager.open()` and then reading it all. Java gets a `byte[]`; here it is an `ArrayBuffer`. Java reads synchronously on the calling thread; here the read runs in the background and returns a `Promise`.

## See also

- [`readText()`](readtext.md): read as text
- [`writeBytes()`](writebytes.md): write bytes
