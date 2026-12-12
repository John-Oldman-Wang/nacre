---
type: reference
native: DDMatchFlightNumber.flightNumber
---

# `DDMatchFlightNumber`: `flightNumber` property

The **`flightNumber`** property is the flight number.

## Value

A string.

- Read-only; assigning to it throws `TypeError`.
- The flight number.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Flight UA 123.';
scratch.detectValuesForPatterns(['flightNumber']).then((found) => {
  const match = found.flightNumber === undefined ? undefined : found.flightNumber[0];
  console.log(match === undefined ? 'Not recognized' : match.flightNumber);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `flightNumber`.

## Corresponding iOS API

`DDMatchFlightNumber.flightNumber`.

## See also

- [`DDMatchFlightNumber`](../dd-match-flight-number.md)
