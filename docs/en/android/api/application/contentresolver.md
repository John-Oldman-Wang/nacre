---
type: reference
native: "android.content.Context#getContentResolver"
---

# `Application`: `contentResolver` property

The read-only **`contentResolver`** property is the app's [`ContentResolver`](../content-resolver.md): reading and writing content by an address such as `content://…`.

- Reading: [`read()`](../content-resolver/read.md) reads an image sent by the keyboard or a photo returned by the photo picker, and [`getType()`](../content-resolver/gettype.md) asks for the content's type.
- Writing: [`insert()`](../content-resolver/insert.md), [`update()`](../content-resolver/update.md) and [`delete()`](../content-resolver/delete.md) add, change and delete rows, and [`write()`](../content-resolver/write.md) writes content, for example to save an image to the gallery.
- Keeping a read or write grant: [`takePersistableUriPermission()`](../content-resolver/takepersistableuripermission.md), so the App can still read a photo the user picked the next time it opens.

## Value

A `ContentResolver`.

- Readable: yes. Every read returns the same object; `application.contentResolver === application.contentResolver` is `true`.
- Writable: no.
- It exists on every Android version. It can be read at the top level of `main.js`, with no need to wait for an activity.

## Examples

```js
const resolver = application.contentResolver;
console.log(resolver instanceof ContentResolver, resolver === application.contentResolver);
```

**Result**: The console prints `true true`.

## Corresponding Android API

`Context.getContentResolver()`.

## See also

- [`ContentResolver`](../content-resolver.md)
- [Letting the user pick photos, saving images to the gallery](../../guides/photos.md)
