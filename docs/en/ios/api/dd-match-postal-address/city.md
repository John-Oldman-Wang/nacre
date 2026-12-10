---
type: reference
native: DDMatchPostalAddress.city
---

# `DDMatchPostalAddress`: `city` property

The **`city`** property is the city.

## Value

A string or `null`.

- Read-only; assigning to it throws `TypeError`.
- The city, such as `'Cupertino'`. When the text does not have this part, it is `null`.
- It never changes; there is no change event.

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

`DDMatchPostalAddress.city`.

## See also

- [`DDMatchPostalAddress`](../dd-match-postal-address.md)
