---
type: reference
native: android.content.ClipDescription
status: partial
---

# `ClipDescription`

**`ClipDescription`** represents the description of a piece of content on the clipboard: its label, MIME types, when it was put on the clipboard, whether it is sensitive, and whether it was synced over from another device. It doesn't hold the content itself.

It is a value: frozen and unchangeable. It comes from two places: the [`description`](clip-data/description.md) of every [`ClipData`](clip-data.md), and the clipboard's [`primaryClipDescription`](clipboard-manager/primaryclipdescription.md), which doesn't fetch the content on the clipboard.

A MIME type is a string that names a data format, such as `'text/plain'` (plain text) or `'text/html'` (HTML).

**Inheritance**: no parent class.

## Constructor

It can't be created with `new`. `new ClipDescription()` throws:

```
TypeError: Illegal constructor: ClipDescription is built with a ClipData
```

When you create a `ClipData` with [`new ClipData()`](clip-data/constructor.md), its description is created with it.

## Instance properties

All read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`label`](clip-description/label.md) <small>read-only</small> | The label for the user |
| [`mimeTypes`](clip-description/mimetypes.md) <small>read-only</small> | The MIME types of the content |
| [`timestamp`](clip-description/timestamp.md) <small>read-only</small> | When it was put on the clipboard, in milliseconds since 1970 |
| [`isStyledText`](clip-description/isstyledtext.md) <small>read-only</small> | Whether the first item is styled text |
| [`isSensitive`](clip-description/issensitive.md) <small>read-only</small> | Whether it is marked as sensitive |
| [`isRemoteDevice`](clip-description/isremotedevice.md) <small>read-only</small> | Whether it was copied on another device and synced over |

## Examples

### See what is on the clipboard without fetching it

Starting from a blank app, see whether the clipboard has something and when it was copied.

```js
const d = application.clipboardManager.primaryClipDescription;
if (d === null) {
  console.log('The clipboard is empty');
} else {
  const time = d.timestamp === null ? 'unknown' : new Date(d.timestamp).toISOString();
  console.log(d.mimeTypes.join(', '), time);
}
```

**Effect**: When the clipboard is empty it prints `The clipboard is empty`; when it has content it prints the MIME types and when it was copied, such as `text/plain 2026-12-07T08:30:00.000Z`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `description.getLabel()` | `description.label` |
| `description.getMimeTypeCount()`, `getMimeType(i)` | `description.mimeTypes` |
| `description.hasMimeType('text/plain')` | `description.mimeTypes.includes('text/plain')` |
| `description.getTimestamp()` | `description.timestamp` |
| `description.isStyledText()` | `description.isStyledText` |
| `EXTRA_IS_SENSITIVE` in `description.getExtras()` | `description.isSensitive` |
| `EXTRA_IS_REMOTE_DEVICE` in `description.getExtras()` | `description.isRemoteDevice` |

## See also

- [`ClipData`](clip-data.md): the description belongs to it
- [`ClipboardManager`](clipboard-manager.md): `primaryClipDescription` reads the description on the clipboard
