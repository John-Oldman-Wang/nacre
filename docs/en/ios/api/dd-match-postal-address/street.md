---
type: reference
native: DDMatchPostalAddress.street
---

# `DDMatchPostalAddress`: `street` property

The **`street`** property is the street and house number.

## Value

A string or `null`.

- Read-only; assigning to it throws `TypeError`.
- The street and house number. When the text does not have this part, it is `null`.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = '1 Infinite Loop, Cupertino, CA 95014';
scratch.detectValuesForPatterns(['postalAddress']).then((found) => {
  const match = found.postalAddress === undefined ? undefined : found.postalAddress[0];
  console.log(match === undefined ? 'Not recognized' : match.street);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `street`.

## Corresponding iOS API

`DDMatchPostalAddress.street`.

## See also

- [`DDMatchPostalAddress`](../dd-match-postal-address.md)
