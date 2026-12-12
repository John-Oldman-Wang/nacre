---
type: reference
native: UIPasteboard.strings
---

# `UIPasteboard`: `strings` property

The **`strings`** property is all the text on the clipboard, one string per item. Reading it fetches the content; writing it replaces the content.

## Value

An array of strings, or `null`.

- Readable and writable.
- Reading: one element for each item that has text, in item order. When there is no text on the clipboard, it is `null`.
- Writing an array: replaces all the existing content of the clipboard, putting each element in its own item; [`numberOfItems`](numberofitems.md) equals the array's length.
- Writing `null`, `undefined`, or the empty array `[]`: clears the clipboard.
- Every read gives a new array; changing it does not affect the clipboard.

> **Note:** When the content comes from another app, reading `strings` shows a system prompt, and the line does not return until the user responds. See [The system prompt when reading](../ui-pasteboard.md#the-system-prompt-when-reading). To know only whether there is text, read [`hasStrings`](hasstrings.md).

### Invalid values

- Elements that are not strings are converted with `String()`; for example, `[1, true]` is written as `['1', 'true']`. `null` and `undefined` elements become empty strings.
- Writing something that is not an array (and not `null`) throws `TypeError`, and the clipboard does not change. For example, writing a string: `strings must be an array of strings, got "alpha"`.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.strings = ['alpha', 'beta'];
console.log(scratch.numberOfItems, scratch.strings, scratch.string);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `2 ["alpha", "beta"] alpha`.

## Corresponding iOS API

`UIPasteboard.strings`.

## See also

- [`string`](string.md): reads and writes only the first item
- [`items`](items.md): puts text and other representations in the same item
