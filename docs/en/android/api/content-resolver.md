---
type: reference
native: android.content.ContentResolver
status: partial
---

# `ContentResolver`

**`ContentResolver`** represents the entry point for reading content by address: give it an address such as `content://…`, and it tells you what type of content is there and reads the content out.

On Android, images and files that apps hand to each other are usually not a file path but an address starting with `content://`. The content is kept by another app (or the system), and only that app knows where the content is; it also decides whether this app may read it. Images sent by the keyboard, files dragged in, and some content on the clipboard all arrive as such addresses: the `clip` of a [`ReceiveContentEvent`](receive-content-event.md), and the items of a [`ClipData`](clip-data.md) whose `uri` is not `null`. To get the content itself, read it with `ContentResolver`.

There is one `ContentResolver` for the whole app, available from [`application.contentResolver`](application/contentresolver.md). It exists on every Android version, doesn't depend on an activity, and can be used at the top level of `main.js`.

**Inheritance**: `ContentResolver` doesn't inherit from any class.

## Constructor

It can't be created with `new`: `new ContentResolver()` throws `TypeError` with the message `Illegal constructor: ContentResolver is created by the system, not by new`. The only instance comes from [`application.contentResolver`](application/contentresolver.md), and every read returns the same object.

## Instance methods

| Method | Description |
| --- | --- |
| [`getType()`](content-resolver/gettype.md) | The MIME type of the content at an address, without reading the content |
| [`read()`](content-resolver/read.md) | Reads all the content at an address in the background, giving a [`Blob`](blob.md) |

## Which addresses can be read

| Address | What it is |
| --- | --- |
| `content://…` | Content kept by another app or by the system |
| `android.resource://…` | A resource in some app's installation package; for example, `android.resource://android/drawable/ic_menu_add` is an icon that comes with the system |
| `file://…` | A file path |

Read addresses on the network (`https://…`) with [`fetch()`](fetch.md). Read the app's own files with [`application.fileSystem`](file-system.md).

Whether a `content://` address can be read is decided by the app that keeps the content. When it doesn't allow it, the `Promise` returned by `read()` is rejected with `NotAllowedError`. When the keyboard sends an image, the permission to read it comes to this app together with the content; whether this permission still holds after the [`receivecontent`](view/receivecontent-event.md) listener returns is **not verified on a device**, so call `read()` inside the listener.

## Examples

### Read an icon that comes with the system

Starting from a blank app, read an icon out of the system's installation package.

```js
async function readIcon() {
  const blob = await application.contentResolver.read('android.resource://android/drawable/ic_menu_add');
  console.log(blob instanceof Blob, blob.size > 0);
}
readIcon();
```

**Result**: The console prints `true true`.

### Show an image sent by the keyboard

A text field takes images; when the keyboard sends an image, it is shown below the text field.

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const field = new EditText();
  const preview = new ImageView();
  root.addView(field);
  root.addView(preview);
  e.activity.contentView = root;

  if (!('receiveContentMimeTypes' in View.prototype)) return;
  field.receiveContentMimeTypes = ['image/*'];
  field.addEventListener('receivecontent', (ev) => {
    const item = ev.clip.items[0];
    if (ev.source !== 'inputMethod' || item.uri === null) return;
    ev.remaining = null;
    application.contentResolver.read(item.uri)
      .then((blob) => AImageDecoder.decodeBitmap(blob))
      .then((bitmap) => {
        preview.drawable = new BitmapDrawable(bitmap);
      })
      .catch((err) => console.log('Could not read the image', err.name));
  });
});
```

**Effect**: On Android 12 and later, when the user picks an image or GIF in the keyboard and sends it, the image appears below the text field, and no text is inserted in the text field; a GIF shows only its first frame. **Not verified on a device.**

## Corresponding Android API

| Java | JS |
| --- | --- |
| `context.getContentResolver()` | `application.contentResolver` |
| `resolver.getType(uri)` | `resolver.getType('content://…')` |
| `resolver.openInputStream(uri)`, then reading to the end | `await resolver.read('content://…')` |

Java's addresses are `Uri` objects; here they are strings. Java's `openInputStream()` opens on the calling thread and gives a stream you have to read to the end and close yourself; here it is read to the end in the background, giving a `Blob`.

## See also

- [`receivecontent`](view/receivecontent-event.md): images sent by the keyboard, and content pasted or dropped in, arrive here
- [`ClipData`](clip-data.md): the `uri` in `items` is an address to read with it
- [`AImageDecoder`](a-image-decoder.md): decode the `Blob` that was read into an image
- [`FileSystem`](file-system.md): read and write the app's own files
