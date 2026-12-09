---
type: reference
native: "android.provider.MediaStore#VOLUME_EXTERNAL"
---

# `MediaStore.VOLUME_EXTERNAL` static property

The **`MediaStore.VOLUME_EXTERNAL`** static property is the volume name for all of the phone's storage volumes taken together. A storage volume is one piece of shared storage: the phone's built-in storage is one volume, and an inserted memory card or USB drive is a volume of its own.

## Value

The string `'external'`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change while the App runs, and there is no change notification.
- Every collection's `EXTERNAL_CONTENT_URI` is an address on this volume: `MediaStore.Images.Media.EXTERNAL_CONTENT_URI` is `'content://media/external/images/media'`.
- To save a new file, don't use it; use the collection on [`MediaStore.VOLUME_EXTERNAL_PRIMARY`](volume_external_primary.md).

## Examples

```js
console.log(MediaStore.VOLUME_EXTERNAL);
console.log(MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL));
```

**Result**: The console prints `external` and `content://media/external/file`.

## Corresponding Android API

`MediaStore.VOLUME_EXTERNAL`.

## See also

- [`MediaStore.VOLUME_EXTERNAL_PRIMARY`](volume_external_primary.md): the phone's built-in primary volume
- [`MediaStore`](../media-store.md)
