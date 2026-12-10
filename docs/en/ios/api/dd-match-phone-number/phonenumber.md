---
type: reference
native: DDMatchPhoneNumber.phoneNumber
---

# `DDMatchPhoneNumber`: `phoneNumber` property

The **`phoneNumber`** property is the phone number, as written in the text.

## Value

A string.

- Read-only; assigning to it throws `TypeError`.
- The phone number, as written in the text.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Call +1 408 555 0100.';
scratch.detectValuesForPatterns(['phoneNumber']).then((found) => {
  const match = found.phoneNumber === undefined ? undefined : found.phoneNumber[0];
  console.log(match === undefined ? 'Not recognized' : match.phoneNumber);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `phoneNumber`.

## Corresponding iOS API

`DDMatchPhoneNumber.phoneNumber`.

## See also

- [`DDMatchPhoneNumber`](../dd-match-phone-number.md)
