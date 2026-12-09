---
type: reference
native: android.provider.MediaStore.Files
---

# `MediaStore.Files` static property

The **`MediaStore.Files`** static property gives the address of the collection in the media store that holds files of every kind together: images, videos, audio, downloads and other files are all in it.

## Value

A frozen object with one member, `getContentUri(volumeName)`: the address of this collection on one volume; see below. It has no `EXTERNAL_CONTENT_URI`.

- Readable: yes. Each read returns the same object.
- Writable: no. Assigning to `MediaStore.Files` throws `TypeError`; the object is frozen, and assigning to its members also throws `TypeError`.
- It doesn't change while the App runs, and there is no change notification.

### `getContentUri()`

```
MediaStore.Files.getContentUri(volumeName)
```

**`volumeName`**

The volume name, a string such as [`MediaStore.VOLUME_EXTERNAL`](volume_external.md). It is converted as a string (`String()`); `null` and `undefined` count as the empty string.

It returns the address of this collection on that volume: `'content://media/<volume name>/file'`. It only builds the address; it doesn't check whether the volume exists.

It throws `TypeError`:

- No argument passed: `Failed to execute 'getContentUri': 1 argument required, but only 0 present.`
- The volume name is the empty string: `Failed to execute 'getContentUri': the volume name is empty`

## Examples

```js
console.log(MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL));
```

**Result**: The console prints `content://media/external/file`.

## Corresponding Android API

`MediaStore.Files.getContentUri(String volumeName)`. Java gives a `Uri`; here it is a string.

## See also

- [`MediaStore.Downloads`](downloads.md): files in the downloads directory
- [`MediaStore`](../media-store.md)
