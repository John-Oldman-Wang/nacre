---
type: reference
native: UIPasteboard.images
---

# `UIPasteboard`: `images` property

The **`images`** property is all the images on the clipboard, one per item. Reading it fetches the content; writing it replaces the content.

## Value

An array of [`UIImage`](../ui-image.md), or `null`.

- Readable and writable.
- Reading: one image for each item that has an image. What you read are new images created from the data on the clipboard, not the objects that were written. When there is no image on the clipboard, it is `null`.
- Writing an array: replaces all the existing content of the clipboard, putting each image in its own item.
- Writing `null`, `undefined`, or the empty array `[]`: clears the clipboard.

> **Note:** When the content comes from another app, reading `images` shows a system prompt, and the line does not return until the user responds. See [The system prompt when reading](../ui-pasteboard.md#the-system-prompt-when-reading).

### Invalid values

- If one element is not a `UIImage`, it throws `TypeError`, and the whole write has no effect: `images[1] must be a UIImage, got "x"`.
- Writing something that is not an array (and not `null`) throws `TypeError`: `images must be an array of UIImage or null, got …`.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
const star = UIImage.systemImageNamed('star.fill');
const heart = UIImage.systemImageNamed('heart.fill');
if (star !== null && heart !== null) {
  scratch.images = [star, heart];
  const back = scratch.images;
  console.log(scratch.numberOfItems, back === null ? 0 : back.length);
}
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `2 2`.

## Corresponding iOS API

`UIPasteboard.images`.

## See also

- [`image`](image.md): reads and writes only the first one
