---
type: reference
native: DDMatchPostalAddress.country
---

# `DDMatchPostalAddress`: `country` property

The **`country`** property is the country.

## Value

A string or `null`.

- Read-only; assigning to it throws `TypeError`.
- The country. When the text does not have this part, it is `null`.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = '1 Infinite Loop, Cupertino, CA 95014';
scratch.detectValuesForPatterns(['postalAddress']).then((found) => {
  const match = found.postalAddress === undefined ? undefined : found.postalAddress[0];
  console.log(match === undefined ? 'Not recognized' : match.country);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `country`.

## Corresponding iOS API

`DDMatchPostalAddress.country`.

## See also

- [`DDMatchPostalAddress`](../dd-match-postal-address.md)
