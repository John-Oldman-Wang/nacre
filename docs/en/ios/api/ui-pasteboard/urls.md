---
type: reference
native: UIPasteboard.URLs
---

# `UIPasteboard`: `URLs` property

The **`URLs`** property is all the URLs on the clipboard, one per item. Reading it fetches the content; writing it replaces the content.

## Value

Reads as an array of strings or `null`; accepts an array of strings and [`URL`](../url.md) objects, or `null`, when written.

- Readable and writable.
- Reading: one element for each item that has a URL, in the URL's full form. When there is no URL on the clipboard, it is `null`.
- Writing an array: replaces all the existing content of the clipboard, putting each element in its own item. Strings are first parsed with `new URL()`.
- Writing `null`, `undefined`, or the empty array `[]`: clears the clipboard.
- Every read gives a new array; changing it does not affect the clipboard.

> **Note:** When the content comes from another app, reading `URLs` shows a system prompt, and the line does not return until the user responds. See [The system prompt when reading](../ui-pasteboard.md#the-system-prompt-when-reading).

### Invalid values

- If one element is not a full URL, it throws `TypeError`; the whole write has no effect, and the clipboard does not change: `URLs[1]: "not a url" is not a valid absolute URL`.
- Writing something that is not an array (and not `null`) throws `TypeError`: `URLs must be an array of URLs or null, got …`.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.URLs = ['https://a.example/', new URL('https://b.example/x')];
console.log(scratch.numberOfItems, scratch.URLs);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `2 ["https://a.example/", "https://b.example/x"]`.

## Corresponding iOS API

`UIPasteboard.URLs`. In ObjC it is an array of `NSURL`; here it reads as an array of strings.

## See also

- [`URL`](url.md): reads and writes only the first one
