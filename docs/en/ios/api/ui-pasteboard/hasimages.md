---
type: reference
native: UIPasteboard.hasImages
---

# `UIPasteboard`: `hasImages` property

The **`hasImages`** property tells whether there is an image on the clipboard. It only queries; it does not fetch the content and does not show a system prompt.

## Value

A boolean.

- Read-only; assigning to it throws `TypeError`.
- `true`: at least one item is an image. A `UIImage` put with [`items`](items.md) under the `'automatic'` key or under an image type such as `'public.png'` also counts.
- `false`: there is none.
- When this app itself changes the content, the [`change`](change-event.md) event fires. There is no event when another app changes the content; read it again after returning to the foreground.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
console.log(scratch.hasImages);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `false`: a newly created clipboard is empty.

## Corresponding iOS API

`UIPasteboard.hasImages`.

## See also

- [`image`](image.md)
