---
type: reference
native: DDMatchPostalAddress
---

# `DDMatchPostalAddress`

**`DDMatchPostalAddress`** represents a postal address recognized in text.

When the patterns passed to [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) include `'postalAddress'`, the result's `postalAddress` key is an array of these: one for each postal address in the text.

**Inheritance**: `EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchPostalAddress`

## Constructor

Cannot be created with `new`. `new DDMatchPostalAddress()` throws `TypeError: Illegal constructor: DDMatchPostalAddress is created by the runtime, not by new`.

## Instance properties

Also inherits [`matchedString`](dd-match/matchedstring.md) from [`DDMatch`](dd-match.md): the recognized original text.

| Property | Description |
| --- | --- |
| [`street`](dd-match-postal-address/street.md) <small>read-only</small> | The street and house number |
| [`city`](dd-match-postal-address/city.md) <small>read-only</small> | The city, such as `'Cupertino'` |
| [`state`](dd-match-postal-address/state.md) <small>read-only</small> | The state or province |
| [`postalCode`](dd-match-postal-address/postalcode.md) <small>read-only</small> | The postal code |
| [`country`](dd-match-postal-address/country.md) <small>read-only</small> | The country |

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = '1 Infinite Loop, Cupertino, CA 95014';
scratch.detectValuesForPatterns(['postalAddress']).then((found) => {
  const match = found.postalAddress === undefined ? undefined : found.postalAddress[0];
  console.log(match === undefined ? 'Not recognized' : match.city);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: Prints `Cupertino`.

## Corresponding iOS API

| ObjC | JS |
| --- | --- |
| `DDMatchPostalAddress.street` | `match.street` |
| `DDMatchPostalAddress.city` | `match.city` |
| `DDMatchPostalAddress.state` | `match.state` |
| `DDMatchPostalAddress.postalCode` | `match.postalCode` |
| `DDMatchPostalAddress.country` | `match.country` |

## See also

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
