---
type: reference
native: DDMatchLink
---

# `DDMatchLink`

**`DDMatchLink`** represents a link recognized in text.

When the patterns passed to [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) include `'link'`, the result's `link` key is an array of these: one for each link in the text.

**Inheritance**: `EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchLink`

## Constructor

Cannot be created with `new`. `new DDMatchLink()` throws `TypeError: Illegal constructor: DDMatchLink is created by the runtime, not by new`.

## Instance properties

Also inherits [`matchedString`](dd-match/matchedstring.md) from [`DDMatch`](dd-match.md): the recognized original text.

| Property | Description |
| --- | --- |
| [`URL`](dd-match-link/url.md) <small>read-only</small> | The link's full URL, such as `'https://example.com/x'` |

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Visit https://example.com/x today.';
scratch.detectValuesForPatterns(['link']).then((found) => {
  const match = found.link === undefined ? undefined : found.link[0];
  console.log(match === undefined ? 'Not recognized' : match.URL);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: Prints `https://example.com/x`.

## Corresponding iOS API

| ObjC | JS |
| --- | --- |
| `DDMatchLink.URL` | `match.URL` |

## See also

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
