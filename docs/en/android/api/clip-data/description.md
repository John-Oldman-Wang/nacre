---
type: reference
native: "android.content.ClipData#getDescription"
---

# `ClipData`: `description` property

The read-only **`description`** property is the description of this content: a [`ClipDescription`](../clip-description.md) with its label, MIME types and when it was put on the clipboard.

## Value

A [`ClipDescription`](../clip-description.md).

- Readable: yes. The same `ClipData` returns the same object on every read.
- Writable: no. Assigning to it throws `TypeError`.
- For one created with [`new ClipData()`](constructor.md): the label and `isSensitive` are the ones given to the constructor, the MIME types are worked out from the items, and `timestamp` and `isStyledText` are `null`.
- For one read from [`primaryClip`](../clipboard-manager/primaryclip.md): it is the description the system gives, and `timestamp` is the moment it was put on the clipboard.

## Examples

```js
const clip = new ClipData({ label: 'Link', items: [{ uri: 'https://example.com/a?b=1' }] });
console.log(clip.description.label, clip.description.mimeTypes.join(','), clip.description.timestamp);
```

**Result**: The console prints `Link text/uri-list null`.

## Corresponding Android API

`ClipData.getDescription()`.

## See also

- [`ClipDescription`](../clip-description.md)
- [`items`](items.md)
