---
type: reference
native: UIPasteboard.pasteboardTypes
---

# `UIPasteboard`: `pasteboardTypes` property

The **`pasteboardTypes`** property lists the representations the first item has, each as a type identifier. It only queries; it does not fetch the content and does not show a system prompt.

## Value

An array of strings.

- Read-only; assigning to it throws `TypeError`.
- Each element is a type identifier, such as `'public.utf8-plain-text'` or `'public.html'`; see [Items and types](../ui-pasteboard.md#items-and-types).
- Only the first item is covered. To see which representations other items have, use [`pasteboardTypesForItemSet()`](pasteboardtypesforitemset.md).
- When the clipboard is empty, it is the empty array `[]`.
- The system decides the order of the array; it is not guaranteed to match the order of writing, and writing formats such as `'public.html'` may also add derived representations such as `'public.rtf'`.
- Every read gives a new array; changing it does not affect the clipboard.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.items = [{ 'public.utf8-plain-text': 'hello', 'public.html': '<b>hello</b>' }];
console.log(scratch.pasteboardTypes.includes('public.html'));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `true` (and the array also includes `'public.utf8-plain-text'` and system-derived RTF representations).

## Corresponding iOS API

`UIPasteboard.pasteboardTypes`.

## See also

- [`containsPasteboardTypes()`](containspasteboardtypes.md): only asks whether certain types are present
