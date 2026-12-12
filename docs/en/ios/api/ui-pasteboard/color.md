---
type: reference
native: UIPasteboard.color
---

# `UIPasteboard`: `color` property

The **`color`** property is the first color on the clipboard. Reading it fetches the content; writing it replaces the content.

## Value

Reads as a color string or `null`; accepts a color string, a [`UIColor`](../ui-color.md), or `null` when written. For how to write color strings, see [`UIColor`](../ui-color.md).

- Readable and writable.
- Reading: the first color. When there is no color on the clipboard, it is `null`. A string that was written reads back unchanged; for example, writing `'#336699'` reads `'#336699'`. When a `UIColor` was written, or the color was put there by another app, it reads as the string the runtime gives that color, the same as reading a view's `backgroundColor`; for example, `UIColor.redColor` reads `'red'`.
- Writing a color: replaces all the existing content of the clipboard, as one item.
- Writing `null` or `undefined`: clears the clipboard.

> **Note:** When the content comes from another app, reading `color` shows a system prompt, and the line does not return until the user responds. See [The system prompt when reading](../ui-pasteboard.md#the-system-prompt-when-reading).

### Invalid values

Writing something that is not a valid color does not throw; a warning is printed to the console, and the clipboard does not change: `[Nacre] color: "not-a-color" is not a valid color, ignored`.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.color = '#336699';
console.log(scratch.color, scratch.hasColors);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `#336699 true`.

## Corresponding iOS API

`UIPasteboard.color`. In ObjC it is a `UIColor`; here it reads and writes color strings, and also accepts a `UIColor` when written.

## See also

- [`colors`](colors.md): all the colors
- [`UIColor`](../ui-color.md): how to write color strings
