---
type: reference
native: UIPasteboard.colors
---

# `UIPasteboard`: `colors` property

The **`colors`** property is all the colors on the clipboard, one per item. Reading it fetches the content; writing it replaces the content.

## Value

Reads as an array of color strings or `null`; accepts an array of color strings and [`UIColor`](../ui-color.md) objects, or `null`, when written.

- Readable and writable.
- Reading: one element for each item that has a color; the strings follow the same rules as [`color`](color.md). When there is no color on the clipboard, it is `null`.
- Writing an array: replaces all the existing content of the clipboard, putting each color in its own item.
- Writing `null`, `undefined`, or the empty array `[]`: clears the clipboard.
- Every read gives a new array; changing it does not affect the clipboard.

> **Note:** When the content comes from another app, reading `colors` shows a system prompt, and the line does not return until the user responds. See [The system prompt when reading](../ui-pasteboard.md#the-system-prompt-when-reading).

### Invalid values

- If one element is not a valid color (including `null`): it does not throw; a warning is printed to the console, the whole write has no effect, and the clipboard does not change. For example, `['#000000', 'nope']` prints `[Nacre] colors: "nope" is not a valid color, ignored`.
- Writing something that is not an array (and not `null`) throws `TypeError`: `colors must be an array of colors or null, got …`.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.colors = ['#112233', '#445566'];
console.log(scratch.numberOfItems, scratch.colors);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `2 ["#112233", "#445566"]`.

## Corresponding iOS API

`UIPasteboard.colors`. In ObjC it is an array of `UIColor`; here it reads as an array of color strings.

## See also

- [`color`](color.md): reads and writes only the first one
