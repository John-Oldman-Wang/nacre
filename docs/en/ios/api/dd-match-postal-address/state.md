---
type: reference
native: DDMatchPostalAddress.state
---

# `DDMatchPostalAddress`: `state` property

The **`state`** property is the state or province.

## Value

A string or `null`.

- Read-only; assigning to it throws `TypeError`.
- The state or province. When the text does not have this part, it is `null`.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = '1 Infinite Loop, Cupertino, CA 95014';
scratch.detectValuesForPatterns(['postalAddress']).then((found) => {
  const match = found.postalAddress === undefined ? undefined : found.postalAddress[0];
  console.log(match === undefined ? 'Not recognized' : match.state);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `state`.

## Corresponding iOS API

`DDMatchPostalAddress.state`.

## See also

- [`DDMatchPostalAddress`](../dd-match-postal-address.md)
