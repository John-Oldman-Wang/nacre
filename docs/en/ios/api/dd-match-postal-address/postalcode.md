---
type: reference
native: DDMatchPostalAddress.postalCode
---

# `DDMatchPostalAddress`: `postalCode` property

The **`postalCode`** property is the postal code.

## Value

A string or `null`.

- Read-only; assigning to it throws `TypeError`.
- The postal code. When the text does not have this part, it is `null`.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = '1 Infinite Loop, Cupertino, CA 95014';
scratch.detectValuesForPatterns(['postalAddress']).then((found) => {
  const match = found.postalAddress === undefined ? undefined : found.postalAddress[0];
  console.log(match === undefined ? 'Not recognized' : match.postalCode);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `postalCode`.

## Corresponding iOS API

`DDMatchPostalAddress.postalCode`.

## See also

- [`DDMatchPostalAddress`](../dd-match-postal-address.md)
