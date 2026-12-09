---
type: reference
native: "android.provider.MediaStore#VOLUME_EXTERNAL_PRIMARY"
---

# `MediaStore.VOLUME_EXTERNAL_PRIMARY` static property

The **`MediaStore.VOLUME_EXTERNAL_PRIMARY`** static property is the volume name of the phone's built-in shared storage (the primary volume).

## Value

The string `'external_primary'`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change while the App runs, and there is no change notification.
- Pass it to a collection's `getContentUri()` to get that collection's address on the primary volume. Use this address when saving a new file to the media store.

## Examples

```js
console.log(MediaStore.VOLUME_EXTERNAL_PRIMARY);
console.log(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY));
```

**Result**: The console prints `external_primary` and `content://media/external_primary/images/media`.

## Corresponding Android API

`MediaStore.VOLUME_EXTERNAL_PRIMARY`.

## See also

- [`MediaStore.VOLUME_EXTERNAL`](volume_external.md): all volumes taken together
- [`insert()`](../content-resolver/insert.md): add a row to a collection
- [`MediaStore`](../media-store.md)
