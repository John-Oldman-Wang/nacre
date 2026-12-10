---
type: reference
native: DDMatchFlightNumber.airline
---

# `DDMatchFlightNumber`: `airline` property

The **`airline`** property is the airline.

## Value

A string.

- Read-only; assigning to it throws `TypeError`.
- The airline.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Flight UA 123.';
scratch.detectValuesForPatterns(['flightNumber']).then((found) => {
  const match = found.flightNumber === undefined ? undefined : found.flightNumber[0];
  console.log(match === undefined ? 'Not recognized' : match.airline);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `airline`.

## Corresponding iOS API

`DDMatchFlightNumber.airline`.

## See also

- [`DDMatchFlightNumber`](../dd-match-flight-number.md)
