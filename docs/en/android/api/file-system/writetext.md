---
type: reference
native: "java.nio.file.Files#write"
---

# `FileSystem`: `writeText()` method

The **`writeText()`** method writes text into a file as UTF-8, replacing all of the file's previous content.

## Syntax

```
writeText(path, text)
```

### Parameters

**`path`**

The absolute path of the file, a non-empty string that starts with `/`. See [Paths](../file-system.md#paths).

**`text`**

The text to write, a string. No conversion is done: a non-string throws a `TypeError`.

### Return value

`Promise<void>`, fulfilled with `undefined` when the write is done.

- If the file does not exist it is created; if it exists it is replaced as a whole. To add content at the end, read it out, join it, and write the whole thing back.
- The parent directory must already exist and is not created automatically: if it does not exist, the call is rejected with `name` being `'NotFoundError'`. Create it first with [`makeDirectory()`](makedirectory.md).
- Writing into [`assets`](assets.md) is rejected with `name` being `'NoModificationAllowedError'`.
- It writes to a temporary file in the same directory first, and when it is done the temporary file replaces the target, so if an error happens halfway through the write, the original file is unchanged.
- For other failures, see [What you get on errors](../file-system.md#what-you-get-on-errors).

### Exceptions

**`TypeError`**

Thrown on the spot, without returning a `Promise`:

- `path` is not a string, or is an empty string: `writeText: path must be a non-empty string`.
- `path` does not start with `/`: `writeText: path must be absolute (start with '/'), got '<path>'`.
- `text` is not a string: `writeText: the second argument must be a string`.

## Examples

```js
async function saveDraft() {
  const fs = application.fileSystem;
  const path = fs.files + '/draft.txt';
  await fs.writeText(path, 'First version');
  await fs.writeText(path, 'Replaced');
  console.log(await fs.readText(path));
}
saveDraft();
```

**Result**: the console prints `Replaced`. The second write replaced the whole file.

## Corresponding Android API

`Files.write(path, text.getBytes(StandardCharsets.UTF_8))`. Here it writes to a temporary file first and then swaps it in with `Files.move(…, ATOMIC_MOVE)`. Java writes synchronously on the calling thread; here the write runs in the background and returns a `Promise`.

## See also

- [`readText()`](readtext.md): read text
- [`writeBytes()`](writebytes.md): write bytes
- [Save and read a JSON value](../../guides/files.md#save-and-read-a-json-value)
