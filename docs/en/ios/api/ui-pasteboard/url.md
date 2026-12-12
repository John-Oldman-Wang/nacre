---
type: reference
native: UIPasteboard.URL
---

# `UIPasteboard`: `URL` property

The **`URL`** property is the first URL on the clipboard. Reading it fetches the content; writing it replaces the content.

## Value

Reads as a string or `null`; accepts a string, a [`URL`](../url.md) object, or `null` when written.

- Readable and writable.
- Reading: the full form of the first URL, such as `'https://example.com/a?b=1'`. When there is no URL on the clipboard, it is `null`.
- Writing a URL: replaces all the existing content of the clipboard, as one item. A string is first parsed with `new URL()`, and what is stored is the parsed `href`, so what reads back is `new URL(written value).href`, which may differ slightly from what was written.
- Writing `null` or `undefined`: clears the clipboard.
- A `URL` object put under the `'public.url'` type in the first item with [`items`](items.md) can also be read here; for URLs in later items, read [`URLs`](urls.md).

> **Note:** When the content comes from another app, reading `URL` shows a system prompt, and the line does not return until the user responds. See [The system prompt when reading](../ui-pasteboard.md#the-system-prompt-when-reading). To know only whether there is a URL, read [`hasURLs`](hasurls.md).

### Invalid values

Writing a string that is not a full URL (no scheme, or not parseable) throws `TypeError`, and the clipboard does not change: `URL: "not a url" is not a valid absolute URL`. A value that is neither a string nor a `URL` object is first converted with `String()` and then parsed.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.URL = new URL('https://example.com/b');
console.log(scratch.URL, scratch.hasURLs);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `https://example.com/b true`.

## Corresponding iOS API

`UIPasteboard.URL`. In ObjC it is an `NSURL`; here it reads as a string and accepts a string or a `URL` object when written.

## See also

- [`URLs`](urls.md): all the URLs
- [`detectPatternsForPatterns()`](detectpatternsforpatterns.md): asks whether the text looks like a URL without fetching the content
