---
type: reference
native: UIPasteboard.name
---

# `UIPasteboard`: `name` property

The **`name`** property is the clipboard's name.

## Value

A string.

- Read-only; assigning to it throws `TypeError`.
- The system clipboard's name is `'com.apple.UIKit.pboard.general'`.
- For a clipboard created with [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md), it is the name given when it was created.
- For a clipboard created with [`UIPasteboard.pasteboardWithUniqueName()`](pasteboardwithuniquename.md), it is a name chosen by the system, different for each one.
- The name never changes; there is no change event.

## Examples

```js
console.log(UIPasteboard.generalPasteboard.name);
```

**Result**: Prints `com.apple.UIKit.pboard.general`.

## Corresponding iOS API

`UIPasteboard.name`.

## See also

- [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md): get it back by name
