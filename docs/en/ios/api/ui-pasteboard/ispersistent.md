---
type: reference
native: UIPasteboard.persistent
---

# `UIPasteboard`: `isPersistent` property

The **`isPersistent`** property tells whether the clipboard's content is still there after the app quits.

## Value

A boolean.

- Read-only; assigning to it throws `TypeError`.
- `true`: the content is still there after the app quits. The system clipboard and the clipboards the app creates with [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md) and [`UIPasteboard.pasteboardWithUniqueName()`](pasteboardwithuniquename.md) all read `true`.
- `false`: the content is cleared when the app quits.
- The system decides it. It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
console.log(UIPasteboard.generalPasteboard.isPersistent, scratch.isPersistent);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `true true`.

## Corresponding iOS API

`UIPasteboard.persistent`; in ObjC the method that reads it is `isPersistent`. The setter `setPersistent:` has had no effect since iOS 10 and is not available here.

## See also

- [`UIPasteboard.removePasteboardWithName()`](removepasteboardwithname.md): remove it when it is no longer needed
