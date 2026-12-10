---
type: reference
native: UIPasteboard.image
---

# `UIPasteboard`: `image` property

The **`image`** property is the first image on the clipboard. Reading it fetches the content; writing it replaces the content.

## Value

A [`UIImage`](../ui-image.md) or `null`.

- Readable and writable.
- Reading: the first image. When there is no image on the clipboard, it is `null`. What you read is a new image created from the data on the clipboard, not the object that was written, so comparing with `===` gives `false`; its pixel size is the same as the one written.
- Writing an image: replaces all the existing content of the clipboard, as one item. The system stores it in several representations, such as PNG and JPEG, and the pasting side picks the one it recognizes.
- Writing `null` or `undefined`: clears the clipboard.
- Once written, the clipboard holds a copy of the image; changing that `UIImage` afterward does not affect the clipboard.

> **Note:** When the content comes from another app, reading `image` shows a system prompt, and the line does not return until the user responds. See [The system prompt when reading](../ui-pasteboard.md#the-system-prompt-when-reading). To know only whether there is an image, read [`hasImages`](hasimages.md).

### Invalid values

Writing something that is not a `UIImage` (and not `null`) throws `TypeError`, and the clipboard does not change: `image must be a UIImage or null, got "photo.png"`.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
const icon = UIImage.systemImageNamed('star.fill');
if (icon !== null) {
  scratch.image = icon;
  console.log(scratch.hasImages, scratch.image instanceof UIImage);
}
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `true true`.

## Corresponding iOS API

`UIPasteboard.image`.

## See also

- [`images`](images.md): all the images
- [Copy an image](../../guides/clipboard.md#copy-an-image)
