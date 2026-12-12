---
type: reference
native: DDMatch.matchedString
---

# `DDMatch`: `matchedString` property

The **`matchedString`** property is the recognized original text.

## Value

A string.

- Read-only; assigning to it throws `TypeError`.
- It is the part of the text that was recognized, copied exactly. For example, for the link recognized in `'Visit https://example.com/x today.'`, `matchedString` is `'https://example.com/x'`.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Visit https://example.com/x today.';
scratch.detectValuesForPatterns(['link']).then((found) => {
  const match = found.link === undefined ? undefined : found.link[0];
  console.log(match === undefined ? 'Not recognized' : match.matchedString);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: Prints `https://example.com/x`.

## Corresponding iOS API

`DDMatch.matchedString`.

## See also

- [`DDMatch`](../dd-match.md)
